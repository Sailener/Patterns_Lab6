const API_URL = "http://localhost:3000/api/users";
const logEl = document.getElementById("log");

function writeLog(text) {
    if (logEl.innerText === 'Очікування вказівок...') logEl.innerText = '';
    logEl.innerText = text + '\n' + logEl.innerText;
}

async function addUser() {
	const name = document.getElementById("addName").value.trim();
	const email = document.getElementById("addEmail").value.trim();
	const role = document.getElementById("addRole").value;

	if (!name || !email) return writeLog("[ПОМИЛКА] Неповні дані ідентифікації суб'єкта.");

	try {
		const res = await fetch(API_URL, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ name, email, role }),
		});
		const data = await res.json();
		writeLog(`[СИСТЕМА] ${data.message || data.status}`);
		document.getElementById("addName").value = "";
		document.getElementById("addEmail").value = "";
	} catch (e) {
		writeLog("[ФАТАЛЬНА ПОМИЛКА] Сервер модулів безпеки не відповідає.");
	}
}

async function searchUser() {
	const name = document.getElementById("searchName").value.trim();
	if (!name) return writeLog("[УВАГА] Введіть позивний для сканування.");

	try {
		const res = await fetch(`${API_URL}/${name}`);
		const data = await res.json();
		if (data.length > 0) {
            const u = data[0];
			writeLog(`[ЗНАЙДЕНО] ID:${u.id} | ${u.name} | ${u.email} | Рівень: ${u.role}`);
		} else {
            writeLog(`[БАЗА ДАНИХ] Об'єкт '${name}' відсутній в реєстрах.`);
        }
	} catch (e) {
		writeLog("[ФАТАЛЬНА ПОМИЛКА] Сервер сканування недоступний.");
	}
}

async function deleteUser() {
	const name = document.getElementById("searchName").value.trim();
	if (!name) return writeLog("[УВАГА] Введіть позивний для деактивації.");

	try {
		const res = await fetch(`${API_URL}/${name}`, { method: "DELETE" });
		const data = await res.json();
		writeLog(`[СИСТЕМА] ${data.message}`);
	} catch (e) {
		writeLog("[ФАТАЛЬНА ПОМИЛКА] Сервер видалення недоступний.");
	}
}