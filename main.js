import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    deleteDoc,
    doc,
    updateDoc,
    query,
    orderBy,
    where,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

dayjs.extend(window.dayjs_plugin_relativeTime);

// Konfigurasi Firebase
const firebaseConfig = {
    apiKey: "AIzaSyC10KHJQWlFxjWDq-l_HpetqyEQjeWpWVg",
    authDomain: "idea-tracker-chx.firebaseapp.com",
    projectId: "idea-tracker-chx",
    storageBucket: "idea-tracker-chx.firebasestorage.app",
    messagingSenderId: "413766575324",
    appId: "1:413766575324:web:c9122db5227aaf5f0f0019",
    measurementId: "G-2Y8BZ88NZH"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Variabel global
let currentFilter = 'all';
let currentSearchTerm = '';
let unsubscribe = null;
let allIdeasData = [];
let currentSort = 'newest';

// Fungsi utama untuk menginisialisasi aplikasi
export function initializeAppContent() {
    console.log("initializeAppContent dipanggil");

    // Inisialisasi TinyMCE
    initializeTinyMCE();

    // Setup event listeners
    setupEventListeners();

    // Terapkan tema yang tersimpan
    applySavedTheme();

    // Tampilkan email pengguna
    updateUserDisplay();

    // Inisialisasi form dengan tanggal default (hari ini)
    initializeFormDates();
}

// Fungsi untuk mengupdate tampilan email pengguna
function updateUserDisplay() {
    const userEmailElement = document.getElementById('user-email');
    if (userEmailElement && auth.currentUser) {
        userEmailElement.textContent = auth.currentUser.displayName || auth.currentUser.email;
    }
}

// Fungsi untuk inisialisasi TinyMCE
function initializeTinyMCE() {
    tinymce.init({
        selector: '#idea-description',
        plugins: 'link lists code',
        toolbar: 'undo redo | bold italic | alignleft aligncenter alignright | bullist numlist | link code',
        menubar: false,
        height: 200,
        skin: document.body.classList.contains('light-mode') ? 'oxide' : 'oxide-dark',
        content_css: document.body.classList.contains('light-mode') ? 'default' : 'dark',
        setup: function (editor) {
            editor.on('init', function () {
                // Pastikan konten editor sesuai tema
                editor.getContainer().style.borderColor = getComputedStyle(document.documentElement)
                    .getPropertyValue('--border-color').trim();
            });
        }
    });
}

// Fungsi untuk setup semua event listeners
function setupEventListeners() {
    // Form ide baru
    const ideaForm = document.getElementById('idea-form');
    if (ideaForm) {
        ideaForm.addEventListener('submit', handleSaveIdea);
    }

    // Form detail ide
    const detailForm = document.getElementById('detail-form');
    if (detailForm) {
        detailForm.addEventListener('submit', handleUpdateIdea);
    }

    // Tombol close modal detail
    const closeDetailModal = document.getElementById('close-detail-modal');
    if (closeDetailModal) {
        closeDetailModal.addEventListener('click', closeDetailModalHandler);
    }

    // Pencarian
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentSearchTerm = e.target.value.trim().toLowerCase();
                if (auth.currentUser) {
                    listenForIdeas(auth.currentUser.uid);
                }
            }, 300);
        });
    }

    //Sorting
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            if (auth.currentUser) {
                renderIdeas(); // Hanya render ulang, tidak perlu fetch ulang
            }
        });
    }

    const clearSearchBtn = document.getElementById('clear-search');
    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', () => {
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.value = '';
                currentSearchTerm = '';
                if (auth.currentUser) {
                    renderIdeas();
                }
            }
        });
    }
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);

            // Tampilkan/sembunyikan tombol clear
            if (clearSearchBtn) {
                clearSearchBtn.style.display = e.target.value ? 'flex' : 'none';
            }

            searchTimeout = setTimeout(() => {
                currentSearchTerm = e.target.value.trim().toLowerCase();
                if (auth.currentUser) {
                    renderIdeas();
                }
            }, 300);
        });

        // Inisialisasi tampilan tombol clear
        if (clearSearchBtn) {
            clearSearchBtn.style.display = searchInput.value ? 'flex' : 'none';
        }
    }


    // Filter
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            currentFilter = button.dataset.filter;
            if (auth.currentUser) {
                listenForIdeas(auth.currentUser.uid);
            }
        });
    });

    // Toggle tema
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // Modal edit name
    const editNameBtn = document.getElementById('edit-name-btn');
    if (editNameBtn) {
        editNameBtn.addEventListener('click', () => {
            const modal = document.getElementById('edit-name-modal');
            modal.classList.remove('hidden');
            document.body.classList.add('modal-open');
        });
    }

    // Close modal dengan klik di luar
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.classList.add('hidden');
            document.body.classList.remove('modal-open');
        }
    });

    // Escape key untuk close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });
}

// Fungsi untuk menutup semua modal
function closeAllModals() {
    const modals = document.querySelectorAll('.modal-overlay');
    modals.forEach(modal => modal.classList.add('hidden'));
    document.body.classList.remove('modal-open');
}

// Fungsi untuk menerapkan tema yang tersimpan
function applySavedTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const isLightMode = savedTheme === 'light';

    if (isLightMode) {
        document.body.classList.add('light-mode');
        document.getElementById('theme-toggle-btn').textContent = '🌙';
    } else {
        document.body.classList.remove('light-mode');
        document.getElementById('theme-toggle-btn').textContent = '☀️';
    }

    // Update TinyMCE theme
    tinymce.remove();
    initializeTinyMCE();
}

// Fungsi untuk toggle tema
function toggleTheme() {
    const isLightMode = document.body.classList.contains('light-mode');
    const newTheme = isLightMode ? 'dark' : 'light';

    if (isLightMode) {
        document.body.classList.remove('light-mode');
        document.getElementById('theme-toggle-btn').textContent = '☀️';
    } else {
        document.body.classList.add('light-mode');
        document.getElementById('theme-toggle-btn').textContent = '🌙';
    }

    localStorage.setItem('theme', newTheme);

    // Update TinyMCE theme
    tinymce.remove();
    initializeTinyMCE();
}

// Fungsi untuk menginisialisasi tanggal di form
function initializeFormDates() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Format YYYY-MM-DD untuk input date
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const deadlineInput = document.getElementById('idea-deadline');
    if (deadlineInput) {
        deadlineInput.value = tomorrowStr;
        deadlineInput.min = today.toISOString().split('T')[0];
    }

    const deadlineTimeInput = document.getElementById('idea-deadline-time');
    if (deadlineTimeInput) {
        deadlineTimeInput.value = '23:59';
    }
}

// Fungsi untuk menyimpan ide baru
async function handleSaveIdea(e) {
    e.preventDefault();

    const user = auth.currentUser;
    if (!user) {
        showCustomAlert('Anda harus login untuk menyimpan ide', 'error');
        return;
    }

    // Validasi input
    const title = document.getElementById('idea-title').value.trim();
    const description = tinymce.get('idea-description')?.getContent() || '';
    const deadlineDate = document.getElementById('idea-deadline').value;
    const deadlineTime = document.getElementById('idea-deadline-time').value || '23:59';
    const status = document.getElementById('idea-status').value;
    const tagsInput = document.getElementById('idea-tags').value;

    if (!title) {
        showCustomAlert('Judul ide tidak boleh kosong', 'error');
        return;
    }

    if (!deadlineDate) {
        showCustomAlert('Tanggal deadline harus diisi', 'error');
        return;
    }

    // Validasi tanggal deadline tidak boleh sebelum hari ini
    const deadline = new Date(`${deadlineDate}T${deadlineTime}`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (deadline < today) {
        showCustomAlert('Deadline tidak boleh sebelum hari ini', 'error');
        return;
    }

    // Parse tags
    const tags = tagsInput.split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

    // Gabungkan tanggal dan waktu
    const deadlineStr = `${deadlineDate}T${deadlineTime}:00`;

    try {
        await addDoc(collection(db, "ideas"), {
            title: title,
            description: description,
            deadline: deadlineStr,
            status: status,
            tags: tags,
            userId: user.uid,
            createdAt: serverTimestamp(),
            additionalNotes: '',
            completionDate: null,
            updatedAt: serverTimestamp()
        });

        // Reset form
        document.getElementById('idea-form').reset();
        tinymce.get('idea-description').setContent('');

        // Reset tanggal ke default
        initializeFormDates();

        showToast('Ide berhasil disimpan!', 'success');
    } catch (error) {
        console.error("Error saving idea:", error);
        showCustomAlert('Gagal menyimpan ide: ' + error.message, 'error');
    }
}

// Fungsi untuk mendengarkan perubahan pada ide
// Fungsi untuk mendengarkan perubahan pada ide
export function listenForIdeas(userId) {
    if (unsubscribe) {
        unsubscribe();
    }

    let q = query(
        collection(db, "ideas"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
    );

    unsubscribe = onSnapshot(q, (snapshot) => {
        allIdeasData = [];
        snapshot.forEach((doc) => {
            const data = doc.data();

            // Convert createdAt ke Date object dengan aman
            let createdAtDate;
            if (data.createdAt) {
                if (data.createdAt.toDate && typeof data.createdAt.toDate === 'function') {
                    // Jika ini adalah Firestore Timestamp
                    createdAtDate = data.createdAt.toDate();
                } else if (data.createdAt instanceof Date) {
                    // Jika sudah Date object
                    createdAtDate = data.createdAt;
                } else if (typeof data.createdAt === 'string') {
                    // Jika ini string (ISO format)
                    createdAtDate = new Date(data.createdAt);
                } else if (typeof data.createdAt === 'number') {
                    // Jika ini timestamp number
                    createdAtDate = new Date(data.createdAt);
                } else {
                    // Default ke sekarang
                    createdAtDate = new Date();
                }
            } else {
                createdAtDate = new Date();
            }

            // Convert deadline ke Date object dengan aman
            let deadlineDate;
            if (data.deadline) {
                deadlineDate = new Date(data.deadline);
            } else {
                deadlineDate = null;
            }

            // Convert completionDate ke Date object dengan aman
            let completionDate = null;
            if (data.completionDate) {
                if (data.completionDate.toDate && typeof data.completionDate.toDate === 'function') {
                    completionDate = data.completionDate.toDate();
                } else if (data.completionDate instanceof Date) {
                    completionDate = data.completionDate;
                } else if (typeof data.completionDate === 'string') {
                    completionDate = new Date(data.completionDate);
                } else if (typeof data.completionDate === 'number') {
                    completionDate = new Date(data.completionDate);
                }
            }

            allIdeasData.push({
                id: doc.id,
                title: data.title || '',
                description: data.description || '',
                deadline: data.deadline || '',
                deadlineDate: deadlineDate,
                status: data.status || 'Pending',
                tags: data.tags || [],
                userId: data.userId || userId,
                createdAt: createdAtDate,
                additionalNotes: data.additionalNotes || '',
                completionDate: completionDate,
                updatedAt: data.updatedAt || null
            });
        });

        renderIdeas();
    }, (error) => {
        console.error("Error listening for ideas:", error);
        if (error.code === 'failed-precondition') {
            showCustomAlert('Error: Query membutuhkan index. Silakan buat index di Firebase Console.', 'error');
        }
    });
}

function sortIdeas(ideas, sortType) {
    const sortedIdeas = [...ideas];

    switch (sortType) {
        case 'newest':
            return sortedIdeas.sort((a, b) => b.createdAt - a.createdAt);

        case 'oldest':
            return sortedIdeas.sort((a, b) => a.createdAt - b.createdAt);

        case 'deadline-asc': // Terdekat
            return sortedIdeas.sort((a, b) => {
                // Ide tanpa deadline diurutkan terakhir
                if (!a.deadlineDate && !b.deadlineDate) return 0;
                if (!a.deadlineDate) return 1;
                if (!b.deadlineDate) return -1;
                return a.deadlineDate - b.deadlineDate;
            });

        case 'deadline-desc': // Terjauh
            return sortedIdeas.sort((a, b) => {
                if (!a.deadlineDate && !b.deadlineDate) return 0;
                if (!a.deadlineDate) return 1;
                if (!b.deadlineDate) return -1;
                return b.deadlineDate - a.deadlineDate;
            });

        case 'title-asc':
            return sortedIdeas.sort((a, b) =>
                (a.title || '').localeCompare(b.title || '')
            );

        case 'title-desc':
            return sortedIdeas.sort((a, b) =>
                (b.title || '').localeCompare(a.title || '')
            );

        case 'status':
            // Urutkan: On Progress → Pending → Done
            const statusOrder = { 'On Progress': 1, 'Pending': 2, 'Done': 3 };
            return sortedIdeas.sort((a, b) =>
                (statusOrder[a.status] || 4) - (statusOrder[b.status] || 4)
            );

        default:
            return sortedIdeas;
    }
}

// Fungsi untuk merender daftar ide
function renderIdeas() {
    const ideasList = document.getElementById('ideas-list');
    if (!ideasList) return;

    // Filter ide berdasarkan status dan pencarian
    let filteredIdeas = allIdeasData.filter(idea => {
        const isCompleted = idea.status === 'Done';
        const matchesSearch = !currentSearchTerm ||
            idea.title.toLowerCase().includes(currentSearchTerm) ||
            (idea.description && idea.description.toLowerCase().includes(currentSearchTerm)) ||
            idea.tags.some(tag => tag.toLowerCase().includes(currentSearchTerm));

        switch (currentFilter) {
            case 'active':
                return !isCompleted && matchesSearch;
            case 'completed':
                return isCompleted && matchesSearch;
            default:
                return matchesSearch;
        }
    });
    filteredIdeas = sortIdeas(filteredIdeas, currentSort);


    if (filteredIdeas.length === 0) {
        ideasList.innerHTML = `
            <div class="empty-state">
                <i>💡</i>
                <h3>${currentSearchTerm ? 'Ide tidak ditemukan' : 'Belum ada ide'}</h3>
                <p>${currentSearchTerm ? 'Coba cari dengan kata kunci lain' : 'Buat ide pertama Anda!'}</p>
            </div>
        `;
        return;
    }

    ideasList.innerHTML = filteredIdeas.map(idea => {
        const deadline = dayjs(idea.deadline);
        const createdAt = dayjs(idea.createdAt);
        const isCompleted = idea.status === 'Done';
        const completionDate = idea.completionDate ? dayjs(idea.completionDate) : null;

        // Hitung waktu relatif
        const timeAgo = createdAt.fromNow();

        // Hitung selisih waktu jika selesai
        let completionDiff = '';
        if (isCompleted && completionDate && deadline.isValid()) {
            const diffHours = completionDate.diff(deadline, 'hour');
            if (diffHours > 0) {
                const days = Math.floor(diffHours / 24);
                const hours = diffHours % 24;
                completionDiff = ` (+${days}d ${hours}h)`;
            } else if (diffHours < 0) {
                const days = Math.floor(Math.abs(diffHours) / 24);
                const hours = Math.abs(diffHours) % 24;
                completionDiff = ` (${days}d ${hours}h lebih cepat)`;
            } else {
                completionDiff = ' (tepat waktu)';
            }
        }

        // Cek jika deadline sudah lewat
        const isOverdue = !isCompleted && deadline.isValid() && deadline.isBefore(dayjs());

        return `
            <div class="idea-card ${isCompleted ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}" data-id="${idea.id}">
                <div class="idea-card-header">
                    <h3>${idea.title}</h3>
                    <div class="idea-status ${idea.status.toLowerCase().replace(' ', '-')}">
                        ${idea.status}${isOverdue ? ' - Terlambat' : ''}
                    </div>
                </div>
                
                <div class="idea-description-content">
                    ${idea.description || '<i>Tidak ada deskripsi</i>'}
                </div>
                
                <div class="idea-meta">
                    <div class="created-at">
                        <strong>Dibuat:</strong> ${timeAgo}
                    </div>
                    <div class="deadline ${isOverdue ? 'overdue-text' : ''}">
                        <strong>Deadline:</strong> ${deadline.isValid() ? deadline.format('DD MMM YYYY HH:mm') : 'Tidak ada deadline'}
                    </div>
                    ${isCompleted && completionDate ? `
                        <div class="completion-info">
                            <strong>Selesai:</strong> ${completionDate.format('DD MMM YYYY HH:mm')}${completionDiff}
                        </div>
                    ` : ''}
                    ${idea.additionalNotes ? `
                        <div class="additional-notes">
                            <strong>Catatan:</strong> ${idea.additionalNotes.substring(0, 100)}${idea.additionalNotes.length > 100 ? '...' : ''}
                        </div>
                    ` : ''}
                </div>
                
                ${idea.tags.length > 0 ? `
                    <div class="idea-tags">
                        ${idea.tags.map(tag => {
            const isHighlighted = currentSearchTerm && tag.toLowerCase().includes(currentSearchTerm);
            return `<span class="idea-tag ${isHighlighted ? 'highlight' : ''}">${tag}</span>`;
        }).join('')}
                    </div>
                ` : ''}
                
                <div class="card-buttons">
                    <button class="btn-secondary" onclick="openDetailModal('${idea.id}')">
                        Detail
                    </button>
                    ${!isCompleted ? `
                        <button class="btn-success" onclick="markAsDone('${idea.id}')">
                            Selesai
                        </button>
                    ` : ''}
                    <button class="btn-danger" onclick="deleteIdea('${idea.id}')">
                        Hapus
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Fungsi untuk membuka modal detail
window.openDetailModal = function (ideaId) {
    const idea = allIdeasData.find(i => i.id === ideaId);
    if (!idea) return;

    // Isi data ke modal
    document.getElementById('detail-idea-id').value = idea.id;
    document.getElementById('detail-idea-title').textContent = idea.title || 'Tanpa Judul';
    document.getElementById('detail-idea-status').textContent = idea.status || 'Pending';
    document.getElementById('detail-idea-status').className = `status-display ${(idea.status || 'pending').toLowerCase().replace(' ', '-')}`;

    // Format deadline
    let deadlineFormatted = 'Tidak ada deadline';
    if (idea.deadlineDate instanceof Date && !isNaN(idea.deadlineDate)) {
        deadlineFormatted = dayjs(idea.deadlineDate).format('DD MMM YYYY HH:mm');
    } else if (idea.deadline) {
        const deadline = dayjs(idea.deadline);
        if (deadline.isValid()) {
            deadlineFormatted = deadline.format('DD MMM YYYY HH:mm');
        }
    }
    document.getElementById('detail-idea-deadline').textContent = deadlineFormatted;

    // Format completion date
    let completionFormatted = '-';
    if (idea.completionDate) {
        let completionDate;
        if (idea.completionDate instanceof Date && !isNaN(idea.completionDate)) {
            completionDate = dayjs(idea.completionDate);
        } else {
            completionDate = dayjs(idea.completionDate);
        }

        if (completionDate.isValid()) {
            completionFormatted = completionDate.format('DD MMM YYYY HH:mm');
        }
    }
    document.getElementById('detail-completion-date').textContent = completionFormatted;

    document.getElementById('detail-original-description').innerHTML = idea.description || '<i>Tidak ada deskripsi</i>';
    document.getElementById('detail-additional-notes').value = idea.additionalNotes || '';
    document.getElementById('detail-idea-tags').value = idea.tags ? idea.tags.join(', ') : '';

    // Tampilkan/sembunyikan elemen berdasarkan status
    const isCompleted = idea.status === 'Done';
    document.getElementById('additional-notes-container').classList.toggle('hidden', !isCompleted);
    document.getElementById('mark-as-done-btn').classList.toggle('hidden', isCompleted);
    document.getElementById('reopen-idea-btn').classList.toggle('hidden', !isCompleted);

    // Tampilkan modal
    const modal = document.getElementById('detail-modal');
    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');

    // Tambahkan event listener untuk tombol mark as done dan reopen
    const markAsDoneBtn = document.getElementById('mark-as-done-btn');
    const reopenBtn = document.getElementById('reopen-idea-btn');
    const deleteBtn = document.getElementById('delete-idea-btn');

    if (markAsDoneBtn) {
        markAsDoneBtn.onclick = () => markAsDone(idea.id);
    }

    if (reopenBtn) {
        reopenBtn.onclick = () => reopenIdea(idea.id);
    }

    if (deleteBtn) {
        deleteBtn.onclick = () => deleteIdea(idea.id);
    }
}

// Fungsi untuk menutup modal detail
function closeDetailModalHandler() {
    const modal = document.getElementById('detail-modal');
    modal.classList.add('hidden');
    document.body.classList.remove('modal-open');
}

// Fungsi untuk update ide
async function handleUpdateIdea(e) {
    e.preventDefault();

    const ideaId = document.getElementById('detail-idea-id').value;
    const additionalNotes = document.getElementById('detail-additional-notes').value;
    const tagsInput = document.getElementById('detail-idea-tags').value;

    const tags = tagsInput.split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

    try {
        await updateDoc(doc(db, "ideas", ideaId), {
            additionalNotes: additionalNotes,
            tags: tags,
            updatedAt: serverTimestamp()
        });

        closeDetailModalHandler();
        showToast('Perubahan berhasil disimpan!', 'success');
    } catch (error) {
        console.error("Error updating idea:", error);
        showCustomAlert('Gagal menyimpan perubahan', 'error');
    }
}

// Fungsi untuk menandai ide sebagai selesai
window.markAsDone = async function (ideaId) {
    try {
        const { value: formValues } = await Swal.fire({
            title: 'Tandai sebagai Selesai',
            html: `
                <div style="text-align: left;">
                    <label style="display: block; margin-bottom: 5px;">Tanggal Selesai:</label>
                    <input type="date" id="swal-completion-date" value="${new Date().toISOString().split('T')[0]}" 
                           style="width: 100%; padding: 8px; margin-bottom: 10px; border-radius: 4px; border: 1px solid #ddd;">
                    <label style="display: block; margin-bottom: 5px;">Waktu Selesai:</label>
                    <input type="time" id="swal-completion-time" value="${new Date().toTimeString().slice(0, 5)}"
                           style="width: 100%; padding: 8px; margin-bottom: 10px; border-radius: 4px; border: 1px solid #ddd;">
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Simpan',
            cancelButtonText: 'Batal',
            preConfirm: () => {
                const date = document.getElementById('swal-completion-date').value;
                const time = document.getElementById('swal-completion-time').value;
                if (!date || !time) {
                    Swal.showValidationMessage('Harap isi tanggal dan waktu');
                    return false;
                }
                return { date, time };
            }
        });

        if (formValues) {
            const completionTimestamp = `${formValues.date}T${formValues.time}:00`;

            await updateDoc(doc(db, "ideas", ideaId), {
                status: 'Done',
                completionDate: completionTimestamp,
                updatedAt: serverTimestamp()
            });

            showToast('Ide berhasil ditandai sebagai selesai!', 'success');

            // Tutup modal detail jika terbuka
            closeDetailModalHandler();
        }
    } catch (error) {
        console.error("Error marking as done:", error);
        showCustomAlert('Gagal menandai ide sebagai selesai', 'error');
    }
}

// Fungsi untuk membuka kembali ide
async function reopenIdea(ideaId) {
    try {
        await updateDoc(doc(db, "ideas", ideaId), {
            status: 'On Progress',
            completionDate: null,
            updatedAt: serverTimestamp()
        });

        showToast('Ide berhasil dibuka kembali', 'success');
        closeDetailModalHandler();
    } catch (error) {
        console.error("Error reopening idea:", error);
        showCustomAlert('Gagal membuka kembali ide', 'error');
    }
}

// Fungsi untuk menghapus ide
window.deleteIdea = async function (ideaId) {
    const { isConfirmed } = await Swal.fire({
        title: 'Hapus Ide?',
        text: "Ide yang dihapus tidak dapat dikembalikan!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Ya, hapus!',
        cancelButtonText: 'Batal',
        background: document.body.classList.contains('light-mode') ? '#FFFFFF' : '#1E1E1E',
        color: document.body.classList.contains('light-mode') ? '#212529' : '#EAEAEA'
    });

    if (isConfirmed) {
        try {
            await deleteDoc(doc(db, "ideas", ideaId));
            showToast('Ide berhasil dihapus', 'success');

            // Tutup modal detail jika terbuka
            closeDetailModalHandler();
        } catch (error) {
            console.error("Error deleting idea:", error);
            showCustomAlert('Gagal menghapus ide', 'error');
        }
    }
}

// Fungsi untuk menampilkan toast notification
let toastTimeout;
export function showToast(message, type = 'success') {
    const toast = document.getElementById('toast-notification');
    if (!toast) return;

    clearTimeout(toastTimeout);

    toast.textContent = message;
    toast.className = 'toast';
    toast.classList.add(type);
    toast.classList.add('show');

    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Fungsi untuk menampilkan custom alert
export function showCustomAlert(message, type = 'info') {
    let title = '';
    switch (type) {
        case 'success': title = 'Berhasil!'; break;
        case 'error': title = 'Terjadi Kesalahan'; break;
        case 'warning': title = 'Peringatan'; break;
        default: title = 'Informasi';
    }

    Swal.fire({
        title: title,
        text: message,
        icon: type,
        confirmButtonText: 'OK',
        background: document.body.classList.contains('light-mode') ? '#FFFFFF' : '#1E1E1E',
        color: document.body.classList.contains('light-mode') ? '#212529' : '#EAEAEA',
        confirmButtonColor: '#007BFF'
    });
}

// Fungsi untuk membersihkan data saat logout
export function clearIdeasOnLogout() {
    const ideasList = document.getElementById('ideas-list');
    if (ideasList) {
        ideasList.innerHTML = '';
    }

    if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
    }

    allIdeasData = [];
}

// Export fungsi untuk digunakan di auth.js
export { auth };