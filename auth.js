import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-auth.js";
import { listenForIdeas, clearIdeasOnLogout, initializeAppContent, showCustomAlert, showToast } from './main.js';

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
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Elemen DOM
const authContainer = document.getElementById('auth-container');
const appContent = document.getElementById('app-content');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const logoutBtn = document.getElementById('logout-btn');
const userEmailDisplay = document.getElementById('user-email');
const authSwitcher = document.getElementById('auth-switcher');
const editNameBtn = document.getElementById('edit-name-btn');
const editNameModal = document.getElementById('edit-name-modal');
const editNameForm = document.getElementById('edit-name-form');
const cancelEditNameBtn = document.getElementById('cancel-edit-name');
const displayNameInput = document.getElementById('display-name-input');

// Pantau status autentikasi
onAuthStateChanged(auth, (user) => {
    if (user) {
        // Pengguna login
        authContainer.classList.add('hidden');
        appContent.classList.remove('hidden');
        
        // Tampilkan nama/email pengguna
        if (userEmailDisplay) {
            userEmailDisplay.textContent = user.displayName || user.email || 'Pengguna';
        }
        
        // Inisialisasi konten aplikasi
        try {
            initializeAppContent();
            listenForIdeas(user.uid);
        } catch (error) {
            console.error("Error initializing app content:", error);
        }
    } else {
        // Pengguna logout
        authContainer.classList.remove('hidden');
        appContent.classList.add('hidden');
        
        if (userEmailDisplay) {
            userEmailDisplay.textContent = '';
        }
        
        clearIdeasOnLogout();
    }
});

// Inisialisasi event listeners saat DOM siap
document.addEventListener('DOMContentLoaded', function() {
    // Setup form login
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            
            if (!email || !password) {
                showCustomAlert('Email dan password harus diisi', 'error');
                return;
            }
            
            try {
                await signInWithEmailAndPassword(auth, email, password);
                loginForm.reset();
                showToast('Login berhasil!', 'success');
            } catch (error) {
                console.error("Login error:", error);
                let errorMessage = "Gagal login. ";
                
                switch (error.code) {
                    case 'auth/invalid-email':
                        errorMessage += 'Email tidak valid.';
                        break;
                    case 'auth/user-disabled':
                        errorMessage += 'Akun dinonaktifkan.';
                        break;
                    case 'auth/user-not-found':
                        errorMessage += 'Pengguna tidak ditemukan.';
                        break;
                    case 'auth/wrong-password':
                        errorMessage += 'Password salah.';
                        break;
                    default:
                        errorMessage += error.message;
                }
                
                showCustomAlert(errorMessage, 'error');
            }
        });
    }
    
    // Setup form register
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;
            
            if (!email || !password) {
                showCustomAlert('Email dan password harus diisi', 'error');
                return;
            }
            
            if (password.length < 6) {
                showCustomAlert('Password minimal 6 karakter', 'error');
                return;
            }
            
            try {
                await createUserWithEmailAndPassword(auth, email, password);
                registerForm.reset();
                showToast('Registrasi berhasil!', 'success');
            } catch (error) {
                console.error("Registration error:", error);
                let errorMessage = "Gagal mendaftar. ";
                
                switch (error.code) {
                    case 'auth/email-already-in-use':
                        errorMessage += 'Email sudah digunakan.';
                        break;
                    case 'auth/invalid-email':
                        errorMessage += 'Email tidak valid.';
                        break;
                    case 'auth/operation-not-allowed':
                        errorMessage += 'Operasi tidak diizinkan.';
                        break;
                    case 'auth/weak-password':
                        errorMessage += 'Password terlalu lemah.';
                        break;
                    default:
                        errorMessage += error.message;
                }
                
                showCustomAlert(errorMessage, 'error');
            }
        });
    }
    
    // Setup tombol Google login/register
    const googleLoginBtn = document.getElementById('google-login-btn');
    const googleRegisterBtn = document.getElementById('google-register-btn');
    
    if (googleLoginBtn) {
        googleLoginBtn.addEventListener('click', handleGoogleAuth);
    }
    
    if (googleRegisterBtn) {
        googleRegisterBtn.addEventListener('click', handleGoogleAuth);
    }
    
    // Setup auth switcher (login/register toggle)
    if (authSwitcher) {
        authSwitcher.addEventListener('click', (e) => {
            e.preventDefault();
            
            if (e.target.tagName === 'A') {
                loginForm.classList.toggle('hidden');
                registerForm.classList.toggle('hidden');
                
                if (loginForm.classList.contains('hidden')) {
                    authSwitcher.innerHTML = 'Sudah punya akun? <a href="#">Login di sini</a>';
                } else {
                    authSwitcher.innerHTML = 'Belum punya akun? <a href="#">Register di sini</a>';
                }
            }
        });
    }
    
    // Setup logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await signOut(auth);
                showToast('Logout berhasil', 'success');
            } catch (error) {
                console.error("Logout error:", error);
                showCustomAlert('Gagal logout', 'error');
            }
        });
    }
    
    // Setup edit name modal
    if (editNameBtn) {
        editNameBtn.addEventListener('click', () => {
            if (!auth.currentUser) return;
            
            displayNameInput.value = auth.currentUser.displayName || '';
            editNameModal.classList.remove('hidden');
            document.body.classList.add('modal-open');
        });
    }
    
    if (cancelEditNameBtn) {
        cancelEditNameBtn.addEventListener('click', () => {
            editNameModal.classList.add('hidden');
            document.body.classList.remove('modal-open');
        });
    }
    
    if (editNameForm) {
        editNameForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!auth.currentUser) return;
            
            const newDisplayName = displayNameInput.value.trim();
            
            if (!newDisplayName) {
                showCustomAlert('Nama tidak boleh kosong', 'error');
                return;
            }
            
            try {
                await updateProfile(auth.currentUser, {
                    displayName: newDisplayName
                });
                
                // Update tampilan
                if (userEmailDisplay) {
                    userEmailDisplay.textContent = newDisplayName;
                }
                
                editNameModal.classList.add('hidden');
                document.body.classList.remove('modal-open');
                showToast('Nama berhasil diperbarui', 'success');
            } catch (error) {
                console.error("Error updating profile:", error);
                showCustomAlert('Gagal memperbarui nama', 'error');
            }
        });
    }
    
    // Setup close modal dengan klik di luar
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.classList.add('hidden');
            document.body.classList.remove('modal-open');
        }
    });
});

// Fungsi untuk handle Google authentication
async function handleGoogleAuth() {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        
        showToast(`Berhasil login sebagai ${user.displayName}`, 'success');
    } catch (error) {
        console.error("Google auth error:", error);
        let errorMessage = "Gagal login dengan Google. ";
        
        switch (error.code) {
            case 'auth/popup-closed-by-user':
                errorMessage = 'Popup login ditutup.';
                break;
            case 'auth/cancelled-popup-request':
                errorMessage = 'Permintaan login dibatalkan.';
                break;
            case 'auth/popup-blocked':
                errorMessage = 'Popup diblokir oleh browser. Izinkan popup untuk situs ini.';
                break;
            case 'auth/unauthorized-domain':
                errorMessage = 'Domain ini tidak diizinkan untuk login dengan Google.';
                break;
            default:
                errorMessage += error.message;
        }
        
        showCustomAlert(errorMessage, 'error');
    }
}