const API_URL = 'http://localhost:3000/api';
let currentRole = '';
let currentUser = null;
let currentSession = null;
let pollInterval = null;

// Ekranları Yönetme
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function logout() {
    currentRole = '';
    currentUser = null;
    currentSession = null;
    if(pollInterval) clearInterval(pollInterval);
    showScreen('login-screen');
    document.getElementById('user-selection').classList.add('hidden');
}

// Rol Seçimi
function setRole(role) {
    currentRole = role;
    document.getElementById('role-title').innerText = `${role} Seçimi`;
    document.getElementById('user-selection').classList.remove('hidden');
    
    const endpoint = role === 'Kullanici' ? '/kullanicilar' : '/personeller';
    fetch(API_URL + endpoint)
        .then(res => res.json())
        .then(data => {
            const dropdown = document.getElementById('user-dropdown');
            dropdown.innerHTML = '';
            
            if (role === 'Lider') {
                data = data.filter(d => d.Rol === 'Takım Lideri');
            } else if (role === 'Personel') {
                data = data.filter(d => d.Rol === 'Canlı Destek Uzmanı');
            }

            data.forEach(item => {
                const option = document.createElement('option');
                option.value = role === 'Kullanici' ? item.Kullanici_ID : item.Personel_ID;
                option.textContent = item.Ad_Soyad;
                dropdown.appendChild(option);
            });
        });
}

// Sisteme Giriş
function login() {
    const dropdown = document.getElementById('user-dropdown');
    const id = dropdown.value;
    const name = dropdown.options[dropdown.selectedIndex].text;
    
    currentUser = { id, name };

    if (currentRole === 'Kullanici') {
        document.getElementById('customer-name').innerText = name;
        showScreen('customer-screen');
        loadCustomerSessions();
    } else if (currentRole === 'Personel') {
        document.getElementById('staff-name').innerText = name;
        showScreen('staff-screen');
        loadStaffSessions();
        pollInterval = setInterval(loadStaffSessions, 5000);
    } else if (currentRole === 'Lider') {
        showScreen('leader-screen');
        
        // Personel dropdown'ını doldur
        fetch(API_URL + '/personeller')
            .then(res => res.json())
            .then(data => {
                const select = document.getElementById('leader-perf-personel');
                if (select) {
                    select.innerHTML = '<option value="">Personel Seçin</option>';
                    data.filter(d => d.Rol === 'Canlı Destek Uzmanı').forEach(item => {
                        const option = document.createElement('option');
                        option.value = item.Personel_ID;
                        option.textContent = item.Ad_Soyad;
                        select.appendChild(option);
                    });
                }
            });

        loadLeaderData();
        pollInterval = setInterval(loadLeaderData, 5000);
    }
}


function loadCustomerSessions() {
    fetch(API_URL + '/kullanici_oturumlari/' + currentUser.id)
    .then(res => res.json())
    .then(sessions => {
        const list = document.getElementById('customer-sessions');
        list.innerHTML = '';
        sessions.forEach(s => {
            const li = document.createElement('li');
            li.className = 'session-item';
            if (currentSession && currentSession.Oturum_ID === s.Oturum_ID) {
                li.classList.add('active');
            }
            // Duruma göre renk veriyoruz.
            const durumRenk = s.Durum === 'Çözüldü' ? 'green' : (s.Durum === 'Bekliyor' ? 'orange' : '#3b82f6');
            li.innerHTML = `<h4>${s.Siparis_No}</h4>
                            <p>Durum: <span style="color:${durumRenk}">${s.Durum}</span></p>
                            <p style="font-size: 0.7rem;">ID: #${s.Oturum_ID}</p>`;
            li.onclick = () => selectSessionForCustomer(s);
            list.appendChild(li);
        });
    });
}

function selectSessionForCustomer(session) {
    currentSession = session;
    document.getElementById('customer-chat-status').innerText = `Oturum #${session.Oturum_ID} | ${session.Siparis_No} | ${session.Durum}`;
    
    const isClosed = session.Durum === 'Çözüldü';
    document.getElementById('customer-message').disabled = isClosed;
    document.getElementById('customer-send-btn').disabled = isClosed;
    if(isClosed) {
        document.getElementById('customer-message').placeholder = "Bu sohbet sonlandırılmıştır.";
    } else {
        document.getElementById('customer-message').placeholder = "Mesajınızı yazın...";
    }
    
    loadCustomerSessions();
    loadMessages('customer-chat-box');
    if(window.customerPollInterval) clearInterval(window.customerPollInterval);
    
    if (!isClosed) {
        window.customerPollInterval = setInterval(() => {
            loadMessages('customer-chat-box');
            checkSessionStatus();
        }, 2000);
    }
}

function checkSessionStatus() {
    if (!currentSession) return;
    fetch(API_URL + '/oturum_durumu/' + currentSession.Oturum_ID)
    .then(res => res.json())
    .then(data => {
        if (data && data.Durum === 'Çözüldü' && currentSession.Durum !== 'Çözüldü') {
            currentSession.Durum = 'Çözüldü';
            clearInterval(window.customerPollInterval);
            selectSessionForCustomer(currentSession); // Ekranı kilitle
            
            // Anketi açmak için.
            document.getElementById('survey-modal').classList.remove('hidden');
        }
    });
}

function submitSurvey() {
    const score = document.getElementById('survey-score').value;
    const comment = document.getElementById('survey-comment').value;
    
    fetch(API_URL + '/anket_gonder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oturumId: currentSession.Oturum_ID, puan: score, yorum: comment })
    }).then(() => {
        document.getElementById('survey-modal').classList.add('hidden');
        alert("Geri bildiriminiz için teşekkürler!");
    });
}

function startCustomerSession() {
    fetch(API_URL + '/oturum_baslat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kullaniciId: currentUser.id, siparisNo: 'SIP-' + Math.floor(Math.random()*10000) })
    })
    .then(res => res.json())
    .then(session => {
        selectSessionForCustomer(session);
    });
}

function sendMessageCustomer() {
    const input = document.getElementById('customer-message');
    const text = input.value.trim();
    if (!text || !currentSession) return;

    fetch(API_URL + '/mesaj_gonder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oturumId: currentSession.Oturum_ID, gonderenTipi: 'Kullanici', mesajMetni: text })
    }).then(() => {
        input.value = '';
        loadMessages('customer-chat-box');
    });
}


function loadStaffSessions() {
    // Kendi aktif oturumlarını getirmek için
    fetch(API_URL + '/personel_oturumlari/' + currentUser.id)
    .then(res => res.json())
    .then(sessions => {
        const list = document.getElementById('staff-sessions');
        list.innerHTML = '';
        sessions.forEach(s => {
            const li = document.createElement('li');
            li.className = 'session-item';
            if (currentSession && currentSession.Oturum_ID === s.Oturum_ID) {
                li.classList.add('active');
            }
            li.innerHTML = `<h4>${s.Kullanici_Adi}</h4><p>Oturum: ${s.Oturum_ID} | ${s.Siparis_No}</p>`;
            li.onclick = () => selectSessionForStaff(s);
            list.appendChild(li);
        });
    });

    // Havuzdaki Bekleyen Oturumları getirmek için
    fetch(API_URL + '/bekleyen_oturumlari')
    .then(res => res.json())
    .then(sessions => {
        const list = document.getElementById('staff-waiting-sessions');
        list.innerHTML = '';
        sessions.forEach(s => {
            const li = document.createElement('li');
            li.className = 'session-item';
            li.innerHTML = `<h4>${s.Kullanici_Adi}</h4>
                            <p>Oturum: ${s.Oturum_ID} | ${s.Siparis_No}</p>
                            <button onclick="claimSession(${s.Oturum_ID})" class="primary-btn" style="margin-top: 5px; font-size: 0.8rem; padding: 0.5rem;">Sohbeti Al</button>`;
            list.appendChild(li);
        });
    });
}

function setStaffStatus(durumTipi) {
    fetch(API_URL + '/personel_durum_guncelle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personelId: currentUser.id, durumTipi: durumTipi })
    }).then(() => {
        alert("Durumunuz '" + durumTipi + "' olarak güncellendi.");
    });
}

function claimSession(oturumId) {
    fetch(API_URL + '/oturumu_al', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oturumId: oturumId, personelId: currentUser.id })
    }).then(() => {
        loadStaffSessions();
    });
}

function selectSessionForStaff(session) {
    currentSession = session;
    document.getElementById('staff-chat-header').innerText = `${session.Kullanici_Adi} ile Görüşme`;
    document.getElementById('staff-message').disabled = false;
    document.getElementById('staff-send-btn').disabled = false;
    document.getElementById('staff-close-btn').disabled = false;
    
    loadStaffSessions(); // UI'ı yenilemek için (active class'ı eklemek)
    loadMessages('staff-chat-box');
    if(window.staffPollInterval) clearInterval(window.staffPollInterval);
    window.staffPollInterval = setInterval(() => loadMessages('staff-chat-box'), 2000);
}

function sendMessageStaff() {
    const input = document.getElementById('staff-message');
    const text = input.value.trim();
    if (!text || !currentSession) return;

    fetch(API_URL + '/mesaj_gonder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oturumId: currentSession.Oturum_ID, gonderenTipi: 'Personel', mesajMetni: text })
    }).then(() => {
        input.value = '';
        loadMessages('staff-chat-box');
    });
}

function closeSession() {
    if (!currentSession) return;
    fetch(API_URL + '/oturum_kapat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oturumId: currentSession.Oturum_ID })
    }).then(() => {
        currentSession = null;
        document.getElementById('staff-chat-header').innerText = 'Lütfen bir oturum seçin';
        document.getElementById('staff-chat-box').innerHTML = '';
        document.getElementById('staff-message').disabled = true;
        document.getElementById('staff-send-btn').disabled = true;
        document.getElementById('staff-close-btn').disabled = true;
        if(window.staffPollInterval) clearInterval(window.staffPollInterval);
        loadStaffSessions();
    });
}


function loadMessages(containerId) {
    if (!currentSession) return;
    fetch(API_URL + '/mesajlar/' + currentSession.Oturum_ID)
    .then(res => res.json())
    .then(messages => {
        const box = document.getElementById(containerId);
        const shouldScroll = box.scrollTop + box.clientHeight === box.scrollHeight;
        
        box.innerHTML = '';
        messages.forEach(m => {
            const div = document.createElement('div');
            const isMe = (currentRole === 'Kullanici' && m.Gonderen_Tipi === 'Kullanici') || 
                         (currentRole === 'Personel' && m.Gonderen_Tipi === 'Personel');
            
            div.className = `message ${isMe ? 'user-msg' : 'staff-msg'}`;
            const dateObj = new Date(m.Gonderim_Zamani);
            const timeStr = dateObj.toLocaleTimeString('tr-TR', {hour: '2-digit', minute:'2-digit'});
            
            div.innerHTML = `<div>${m.Mesaj_Metni}</div><div style="font-size: 0.7rem; text-align: right; margin-top: 4px; opacity: 0.7;">${timeStr}</div>`;
            box.appendChild(div);
        });

        if (shouldScroll) {
            box.scrollTop = box.scrollHeight;
        }
    });
}


function loadLeaderData() {
    fetch(API_URL + '/lider_verileri')
    .then(res => res.json())
    .then(data => {
        const tbodyCrit = document.querySelector('#leader-critical-table tbody');
        tbodyCrit.innerHTML = '';
        data.incelemeBekleyenler.forEach(item => {
            tbodyCrit.innerHTML += `
                <tr>
                    <td>#${item.Oturum_ID}</td>
                    <td>${item.Siparis_No}</td>
                    <td>${item.Kullanici_Adi}</td>
                    <td>${item.Personel_Adi || 'Atanmadı'}</td>
                    <td>
                        <button onclick="viewLeaderLog(${item.Oturum_ID}, '${item.Siparis_No}')" class="outline-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;">Logları Oku</button>
                        <button onclick="setLeaderDecision(${item.Oturum_ID}, 'Sorunsuz')" class="outline-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem; color: green; border-color: green;">Sorunsuz Kapat</button>
                        <button onclick="setLeaderDecision(${item.Oturum_ID}, 'Sorunlu')" class="outline-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem; color: red; border-color: red;">Sorunlu (Arşivle)</button>
                    </td>
                </tr>
            `;
        });

        const tbodyAll = document.querySelector('#leader-all-table tbody');
        if(tbodyAll) {
            tbodyAll.innerHTML = '';
            data.tumOturumlar.forEach(item => {
                const isCrit = item.Durum === 'Lider İncelemesi Bekliyor' || item.Durum === 'Sorunlu' ? 'color: #ef4444; font-weight:bold;' : '';
                tbodyAll.innerHTML += `
                    <tr>
                        <td>#${item.Oturum_ID}</td>
                        <td>${item.Siparis_No}</td>
                        <td>${item.Kullanici_Adi}</td>
                        <td>${item.Personel_Adi || 'Atanmadı'}</td>
                        <td style="${isCrit}">${item.Durum}</td>
                        <td><button onclick="viewLeaderLog(${item.Oturum_ID}, '${item.Siparis_No}')" class="outline-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;">Mesajları Gör</button></td>
                    </tr>
                `;
            });
        }

        const tbodyProb = document.querySelector('#leader-problematic-table tbody');
        if(tbodyProb) {
            tbodyProb.innerHTML = '';
            data.sorunluOturumlar.forEach(item => {
                tbodyProb.innerHTML += `
                    <tr>
                        <td>#${item.Oturum_ID}</td>
                        <td>${item.Siparis_No}</td>
                        <td>${item.Kullanici_Adi}</td>
                        <td>${item.Personel_Adi || 'Atanmadı'}</td>
                        <td><button onclick="viewLeaderLog(${item.Oturum_ID}, '${item.Siparis_No}')" class="outline-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem; color:red; border-color:red;">Krizi İncele</button></td>
                    </tr>
                `;
            });
        }

        const tbodyLive = document.querySelector('#leader-live-staff-table tbody');
        if(tbodyLive) {
            tbodyLive.innerHTML = '';
            data.canliDurum.forEach(item => {
                let statusColor = 'black';
                if(item.Durum_Tipi === 'Sisteme Giriş' || item.Durum_Tipi === 'Chat Bekliyor' || item.Durum_Tipi === 'Aktif Chatte') statusColor = 'green';
                if(item.Durum_Tipi === 'Molada') statusColor = 'orange';
                if(item.Durum_Tipi === 'Sistemden Çıkış') statusColor = 'red';
                
                const timeStr = item.Zaman_Damgasi ? new Date(item.Zaman_Damgasi).toLocaleTimeString('tr-TR') : 'Bilinmiyor';

                tbodyLive.innerHTML += `
                    <tr>
                        <td>#${item.Personel_ID}</td>
                        <td>${item.Ad_Soyad}</td>
                        <td style="color:${statusColor}; font-weight:bold;">${item.Durum_Tipi || 'Veri Yok'}</td>
                        <td>${timeStr}</td>
                        <td><button onclick="viewStaffLogs(${item.Personel_ID}, '${item.Ad_Soyad}')" class="outline-btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;">Geçmiş Loglar</button></td>
                    </tr>
                `;
            });
        }

        const tbodySurvey = document.querySelector('#leader-survey-table tbody');
        if(tbodySurvey) {
            tbodySurvey.innerHTML = '';
            data.anketler.forEach(item => {
                const isBad = item.Puan <= 2 ? 'color: #ef4444; font-weight: bold;' : '';
                tbodySurvey.innerHTML += `
                    <tr>
                        <td>${item.Siparis_No}</td>
                        <td>${item.Kullanici_Adi}</td>
                        <td>${item.Personel_Adi || 'Bilinmiyor'}</td>
                        <td style="${isBad}">${'⭐'.repeat(item.Puan)} (${item.Puan})</td>
                        <td>${item.Musteri_Yorumu || '-'}</td>
                    </tr>
                `;
            });
        }

        const tbodyPerf = document.querySelector('#leader-perf-table tbody');
        if(tbodyPerf) {
            tbodyPerf.innerHTML = '';
            data.performans.forEach(item => {
                tbodyPerf.innerHTML += `
                    <tr>
                        <td>${item.Personel_Adi}</td>
                        <td>${item.Toplam_Oturum_Sayisi}</td>
                        <td>${parseFloat(item.Ortalama_Cevap_Suresi_Saniye).toFixed(1)} sn</td>
                    </tr>
                `;
            });
        }
    });
}


function setLeaderDecision(oturumId, karar) {
    if(!confirm("Bu oturumu '" + karar + "' olarak işaretlemek istediğinize emin misiniz?")) return;

    fetch(API_URL + '/lider_karari', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oturumId: oturumId, karar: karar })
    }).then(() => {
        loadLeaderData();
    });
}

function viewStaffLogs(personelId, adSoyad) {
    document.getElementById('staff-log-modal').classList.remove('hidden');
    document.getElementById('staff-log-title').innerText = adSoyad + " Log Geçmişi";
    
    fetch(API_URL + '/personel_loglari/' + personelId)
    .then(res => res.json())
    .then(logs => {
        const tbody = document.querySelector('#staff-log-table tbody');
        tbody.innerHTML = '';
        if(logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="2" style="text-align:center;">Kayıt bulunamadı.</td></tr>';
            return;
        }
        logs.forEach(l => {
            const timeStr = new Date(l.Zaman_Damgasi).toLocaleString('tr-TR');
            tbody.innerHTML += `
                <tr>
                    <td>${l.Durum_Tipi}</td>
                    <td>${timeStr}</td>
                </tr>
            `;
        });
    });
}

function viewLeaderLog(oturumId, siparisNo) {
    document.getElementById('leader-log-panel').classList.remove('hidden');
    document.getElementById('leader-log-title').innerText = `Oturum #${oturumId} (${siparisNo}) Logları`;
    
    fetch(API_URL + '/mesajlar/' + oturumId)
    .then(res => res.json())
    .then(messages => {
        const box = document.getElementById('leader-log-box');
        box.innerHTML = '';
        
        if (messages.length === 0) {
            box.innerHTML = '<div style="text-align:center; color:gray;">Henüz mesaj yok.</div>';
            return;
        }

        messages.forEach(m => {
            const div = document.createElement('div');
            const isUser = m.Gonderen_Tipi === 'Kullanici';
            div.className = `message ${isUser ? 'staff-msg' : 'user-msg'}`;
            
            const dateObj = new Date(m.Gonderim_Zamani);
            const timeStr = dateObj.toLocaleTimeString('tr-TR', {hour: '2-digit', minute:'2-digit', second:'2-digit'});
            
            div.innerHTML = `<div style="font-weight: bold; font-size: 0.8rem; margin-bottom: 2px;">${m.Gonderen_Tipi}</div>
                             <div>${m.Mesaj_Metni}</div>
                             <div style="font-size: 0.7rem; text-align: right; margin-top: 4px; opacity: 0.7;">${timeStr}</div>`;
            box.appendChild(div);
        });
        box.scrollTop = box.scrollHeight;
    });
}


document.getElementById('customer-message').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') sendMessageCustomer();
});
document.getElementById('staff-message').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') sendMessageStaff();
});

function getPersonelAylikPerformans() {
    const personelId = document.getElementById('leader-perf-personel').value;
    const ay = document.getElementById('leader-perf-ay').value;
    const yil = document.getElementById('leader-perf-yil').value;
    
    if(!personelId) {
        alert("Lütfen bir personel seçin.");
        return;
    }

    fetch(API_URL + '/personel_aylik_performans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personelId, ay, yil })
    })
    .then(res => res.json())
    .then(data => {
        const tbody = document.querySelector('#leader-sp-perf-table tbody');
        tbody.innerHTML = `
            <tr>
                <td>${data.ToplamCagriSayisi || 0}</td>
                <td>${parseFloat(data.OrtalamaSureSaniye || 0).toFixed(1)}</td>
                <td>${parseFloat(data.OrtalamaPuan || 0).toFixed(2)}</td>
                <td>${data.SorunluVakaSayisi || 0}</td>
            </tr>
        `;
    })
    .catch(err => {
        console.error("Performans verisi çekilirken hata:", err);
        alert("Veri getirilemedi.");
    });
}
