const STORAGE_KEY = 'dailyReadings';

let readings = loadReadings();
let editingReadingId = null;

function loadReadings() {
    try {
        const savedReadings = localStorage.getItem(STORAGE_KEY);
        return savedReadings ? JSON.parse(savedReadings) : [];
    } catch (error) {
        console.error('Não foi possível carregar as leituras salvas:', error);
        return [];
    }
}

function saveReadings() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(readings));
    } catch (error) {
        console.error('Não foi possível salvar as leituras:', error);
    }
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Função para pegar iniciais do nome
function getInitials(name) {
    return name
        .split(' ')
        .map(word => word[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
}

function updateStats(data = readings) {
    document.getElementById('totalDaysStat').textContent = `${data.length}/31`;

    const now = new Date();
    const todayValue = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-');

    const todayReading = data.find(item => item.dateValue === todayValue);
    document.getElementById('todayReadingStat').textContent =
        todayReading ? `${todayReading.reader} (${todayReading.dateLabel})` : 'Nenhuma leitura';

    const upcomingReading = data
        .map(item => ({
            ...item,
            dateTime: new Date(`${item.dateValue}T${item.timeValue || '00:00'}:00`)
        }))
        .filter(item => item.dateTime >= now)
        .sort((a, b) => a.dateTime - b.dateTime)[0];

    document.getElementById('nextReadingStat').textContent =
        upcomingReading ? `${upcomingReading.reader} (${upcomingReading.dateLabel})` : 'Nenhuma próxima leitura';
}

// Renderizar a tabela
function renderTable(data) {
    const tbody = document.getElementById('readingsTableBody');
    tbody.innerHTML = '';

    if (data.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td colspan="6" class="empty-state">Nenhuma leitura programada</td>
        `;
        tbody.appendChild(tr);
        lucide.createIcons();
        return;
    }

    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(item.dateLabel)}</td>
            <td>
                <div class="reader-cell">
                    <div class="avatar-circle">${escapeHtml(getInitials(item.reader))}</div>
                    <span>${escapeHtml(item.reader)}</span>
                </div>
            </td>
            <td>${escapeHtml(item.text)}</td>
            <td>${escapeHtml(item.time)}</td>
            <td><span class="badge ${escapeHtml(item.status)}">${escapeHtml(item.status)}</span></td>
            <td>
                <div class="row-actions">
                    <button type="button" class="row-action-btn edit" data-action="edit" data-reading-id="${escapeHtml(item.id)}">Editar</button>
                    <button type="button" class="row-action-btn delete" data-action="delete" data-reading-id="${escapeHtml(item.id)}">Excluir</button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });

    // Reinicializa ícones do Lucide após inserir HTML
    lucide.createIcons();
}

// Gerar Mini Calendário de Dezembro de 2026
function renderMiniCalendar() {
    const grid = document.getElementById('miniCalendarGrid');
    const daysOfWeek = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    grid.innerHTML = '';

    daysOfWeek.forEach(d => {
        const div = document.createElement('div');
        div.className = 'cal-day-name';
        div.textContent = d;
        grid.appendChild(div);
    });

    // Dezembro 2026 começa numa Terça-feira (1 espaço vazio antes)
    const emptySlot = document.createElement('div');
    grid.appendChild(emptySlot);

    for (let day = 1; day <= 31; day++) {
        const div = document.createElement('div');
        div.className = 'cal-day';
        div.textContent = day;

        grid.appendChild(div);
    }
}

// Busca em tempo real
document.getElementById('searchInput').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = readings.filter(item =>
        item.reader.toLowerCase().includes(term) ||
        item.text.toLowerCase().includes(term)
    );
    renderTable(filtered);
});

// Controle do Modal
const modal = document.getElementById('readingModal');
const readingForm = document.getElementById('readingForm');
const confirmDeleteModal = document.getElementById('confirmDeleteModal');
let pendingDeleteId = null;
let deleteTrigger = null;

function resetReadingForm() {
    editingReadingId = null;
    readingForm.reset();
    document.getElementById('readingModalTitle').textContent = 'Programar Nova Leitura';
    document.getElementById('saveReadingBtn').textContent = 'Salvar leitura';
}

function closeReadingModal() {
    modal.classList.remove('open');
    resetReadingForm();
}

function openReadingForEdit(reading) {
    editingReadingId = reading.id;
    document.getElementById('inputDate').value = reading.dateValue;
    document.getElementById('inputReader').value = reading.reader;
    document.getElementById('inputText').value = reading.text;
    document.getElementById('inputTime').value = reading.timeValue || reading.time;
    document.getElementById('inputStatus').value = reading.status;
    document.getElementById('readingModalTitle').textContent = 'Editar leitura programada';
    document.getElementById('saveReadingBtn').textContent = 'Salvar alterações';
    modal.classList.add('open');
}

function openDeleteConfirmation(reading, trigger) {
    pendingDeleteId = reading.id;
    deleteTrigger = trigger;
    document.getElementById('confirmDeleteReader').textContent = reading.reader;
    document.getElementById('confirmDeleteDate').textContent = reading.dateLabel;
    confirmDeleteModal.classList.add('open');
    document.getElementById('cancelDeleteBtn').focus();
}

function closeDeleteConfirmation(restoreFocus = true) {
    pendingDeleteId = null;
    confirmDeleteModal.classList.remove('open');
    if (restoreFocus && deleteTrigger && document.body.contains(deleteTrigger)) {
        deleteTrigger.focus();
    }
    deleteTrigger = null;
}

document.getElementById('openModalBtn').addEventListener('click', () => {
    resetReadingForm();
    modal.classList.add('open');
});
document.getElementById('closeModalBtn').addEventListener('click', closeReadingModal);
document.getElementById('cancelModalBtn').addEventListener('click', closeReadingModal);

document.getElementById('readingsTableBody').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const readingId = Number(button.dataset.readingId);
    const reading = readings.find(item => item.id === readingId);
    if (!reading) return;

    if (button.dataset.action === 'edit') {
        openReadingForEdit(reading);
        return;
    }

    if (button.dataset.action === 'delete') {
        openDeleteConfirmation(reading, button);
    }
});

document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteConfirmation);
confirmDeleteModal.addEventListener('click', (event) => {
    if (event.target === confirmDeleteModal) {
        closeDeleteConfirmation();
    }
});
document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
    if (pendingDeleteId === null) return;

    readings = readings.filter(item => item.id !== pendingDeleteId);
    saveReadings();
    closeDeleteConfirmation(false);
    renderTable(readings);
    updateStats(readings);
    document.getElementById('openModalBtn').focus();
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && confirmDeleteModal.classList.contains('open')) {
        closeDeleteConfirmation();
    }
});

// Adicionar nova leitura
readingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const dateVal = document.getElementById('inputDate').value;
    const readerVal = document.getElementById('inputReader').value;
    const textVal = document.getElementById('inputText').value;
    const timeVal = document.getElementById('inputTime').value;
    const statusVal = document.getElementById('inputStatus').value;

    const dateObj = new Date(dateVal + 'T12:00:00');
    const weekDays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const shortDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const dayNum = dateObj.getDate();
    const monthName = monthNames[dateObj.getMonth()];
    const formattedDate = `${shortDays[dateObj.getDay()]} ${dayNum} ${monthName} — ${weekDays[dateObj.getDay()]}`;

    const readingData = {
        dateLabel: formattedDate,
        dateValue: dateVal,
        timeValue: timeVal,
        reader: readerVal,
        text: textVal,
        time: timeVal,
        status: statusVal
    };

    if (editingReadingId === null) {
        let nextId = Date.now();
        while (readings.some(item => item.id === nextId)) {
            nextId++;
        }
        readings.push({ id: nextId, ...readingData });
    } else {
        readings = readings.map(item =>
            item.id === editingReadingId ? { ...item, ...readingData } : item
        );
    }

    saveReadings();
    renderTable(readings);
    updateStats(readings);
    closeReadingModal();
});

document.getElementById('generatePdfBtn').addEventListener('click', () => {
    const printBody = document.getElementById('pdfReadingsBody');
    const sortedReadings = [...readings].sort((a, b) =>
        `${a.dateValue}T${a.timeValue}`.localeCompare(`${b.dateValue}T${b.timeValue}`)
    );

    printBody.innerHTML = sortedReadings.length
        ? sortedReadings.map(item => `
            <tr>
                <td>${escapeHtml(item.dateLabel)}</td>
                <td>${escapeHtml(item.reader)}</td>
                <td>${escapeHtml(item.text)}</td>
                <td>${escapeHtml(item.time)}</td>
                <td>${escapeHtml(item.status)}</td>
            </tr>
        `).join('')
        : '<tr><td colspan="5" class="pdf-empty">Nenhuma leitura programada</td></tr>';

    window.print();
});

// Inicializar página
renderTable(readings);
updateStats(readings);
renderMiniCalendar();
lucide.createIcons();