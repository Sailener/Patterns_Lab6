const express = require('express');
const { Client } = require('pg');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// Настройки подключения к БД
const client = new Client({
  user: 'postgres',
  host: 'localhost',
  database: 'cybersec_db',
  password: '1111', 
  port: 5432,
});

client.connect()
  .then(() => console.log('[DB] Успешное подключение к PostgreSQL'))
  .catch(err => console.error('[DB_ERROR]', err.stack));

// Создание таблицы, если ее нет
client.query(`CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE,
  email TEXT,
  role TEXT
)`).then(() => console.log('[DB] Таблица users готова к работе'));

class Logger {
  static log(action, details) {
    const time = new Date().toLocaleTimeString('uk-UA');
    console.log(`\n[${time}] [SECURITY_LOG] [${action}]`);
    console.log(`-> ${details}`);
  }
}

// DIP: Абстракция базы данных
class AbstractDB {
  async insert(user) {}
  async find(name) {}
  async delete(name) {}
}

// OCP: Конкретная реализация для PostgreSQL
class PostgresDB extends AbstractDB {
  async insert(user) {
    await client.query('INSERT INTO users (name, email, role) VALUES ($1, $2, $3)', 
      [user.name, user.email, user.role]);
  }

  async find(name) {
    const res = await client.query('SELECT * FROM users WHERE name = $1', [name]);
    return res.rows;
  }

  async delete(name) {
    const res = await client.query('DELETE FROM users WHERE name = $1', [name]);
    return res.rowCount;
  }
}

// SRP & LSP: Классы сущностей
class User { constructor(name, email, role = 'USER') { this.name = name; this.email = email; this.role = role; } }
class Admin extends User { constructor(name, email) { super(name, email, 'ADMIN'); } }
class SuperAdmin extends User { constructor(name, email) { super(name, email, 'SUPER_ADMIN'); } }

class UserFactory {
  static create(name, email, role) {
    if (role === 'ADMIN') return new Admin(name, email);
    if (role === 'SUPER_ADMIN') return new SuperAdmin(name, email);
    return new User(name, email);
  }
}

// SRP: Репозиторий
class UserRepository {
  constructor(db) { this.db = db; }
  
  async addUser(user) { 
    await this.db.insert(user);
    Logger.log('GRANT_ACCESS', `Профиль ${user.name} (${user.role}) сохранен в БД.`);
  }
  
  async searchUser(name) { 
    const result = await this.db.find(name);
    Logger.log('DB_SEARCH', `Поиск профиля: ${name}. Найдено записей: ${result.length}`);
    return result; 
  }
  
  async deleteUser(name) { 
    const count = await this.db.delete(name);
    if(count > 0) Logger.log('REVOKE_ACCESS', `Профиль ${name} навсегда удален из БД.`);
    return count; 
  }
}

const repo = new UserRepository(new PostgresDB());

// Роуты API
app.post('/api/users', async (req, res) => {
  try {
    const { name, email, role } = req.body;
    const user = UserFactory.create(name, email, role);
    await repo.addUser(user);
    res.json({ status: "success", message: `Профиль ${name} успешно активирован.` });
  } catch (error) {
    res.status(500).json({ status: "error", message: "Ошибка записи (возможно, такое имя уже есть)." });
  }
});

app.get('/api/users/:name', async (req, res) => {
  const users = await repo.searchUser(req.params.name);
  res.json(users);
});

app.delete('/api/users/:name', async (req, res) => {
  const count = await repo.deleteUser(req.params.name);
  if (count > 0) res.json({ status: "success", message: `Доступ для ${req.params.name} аннулирован.` });
  else res.status(404).json({ status: "error", message: `Субъект не найден.` });
});

app.listen(3000, () => console.log('\n[SYSTEM] Сервер безопасности запущен на порту 3000'));