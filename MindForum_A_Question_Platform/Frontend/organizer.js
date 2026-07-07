const BASE_URL = window.location.hostname.includes("localhost")
    ? "http://localhost:3000"
    : "https://mindforum-a-question-platform.onrender.com";

const CAT_EMOJI = { trekking:"🥾", workshop:"🎨", photography:"📸", cultural:"🎭", other:"✨" };
const STATUS_CLASS = { upcoming:"upcoming", ongoing:"upcoming", completed:"completed", cancelled:"cancelled" };

let allEvents = [];

async function init() {
    try {
        const res = await fetch(`${BASE_URL}/api/user/me`, { credentials: "include" });
        if (!res.ok) { window.location.href = "/login"; return; }
        const user = await res.json();
        const letter = document.getElementById("avatarLetter");
        if (letter) letter.textContent = user.name.charAt(0).toUpperCase();
    } catch { window.location.href = "/login"; return; }
    await loadEvents();
}

async function loadEvents() {
    try {
        const res = await fetch(`${BASE_URL}/api/experiences/mine`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed");
        allEvents = await res.json();
        updateStats(allEvents);
        renderEvents(allEvents);
    } catch {
        document.getElementById("eventsContainer").innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-circle"></i><h3>Failed to load events</h3></div>`;
    }
}

function updateStats(events) {
    document.getElementById("statTotal").textContent = events.length;
    document.getElementById("statUpcoming").textContent = events.filter(e => e.status === "upcoming").length;
    const totalReg = events.reduce((sum, e) => sum + (e.registrations?.length || 0), 0);
    document.getElementById("statParticipants").textContent = totalReg;
    const revenue = events.reduce((sum, e) => sum + (e.price * e.capacity), 0);
    document.getElementById("statRevenue").textContent = "₹" + revenue.toLocaleString("en-IN");
}

function filterEvents() {
    const val = document.getElementById("statusFilter").value;
    const filtered = val === "all" ? allEvents : allEvents.filter(e => e.status === val);
    renderEvents(filtered);
}

function renderEvents(events) {
    const container = document.getElementById("eventsContainer");
    if (!events.length) {
        container.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-calendar-plus"></i>
            <h3>No experiences yet</h3>
            <p>Create your first experience and start welcoming participants!</p>
            <button onclick="openCreateModal()"><i class="fas fa-plus"></i> Create Experience</button>
        </div>`;
        return;
    }
    container.innerHTML = events.map(exp => {
        const date = new Date(exp.date);
        const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        const regCount = exp.registrations?.length || 0;
        const fillPct = Math.min(100, Math.round((regCount / exp.capacity) * 100));
        const fillClass = fillPct >= 100 ? "full" : fillPct >= 75 ? "high" : "";
        return `
        <div class="event-row">
            <div class="event-row-left">
                <div class="event-row-top">
                    <span class="exp-badge ${exp.category}">${CAT_EMOJI[exp.category] || ""} ${exp.category}</span>
                    <span class="exp-badge ${exp.status}">${exp.status}</span>
                    <span class="event-row-title">${exp.title}</span>
                </div>
                <div class="event-row-meta">
                    <span><i class="fas fa-map-marker-alt"></i>${exp.location}</span>
                    <span><i class="fas fa-calendar"></i>${dateStr} &bull; ${exp.time}</span>
                    <span><i class="fas fa-rupee-sign"></i>₹${exp.price}/person</span>
                    <span><i class="fas fa-users"></i>${regCount}/${exp.capacity} booked</span>
                </div>
                <div class="capacity-bar-wrap">
                    <div class="capacity-bar"><div class="capacity-bar-fill ${fillClass}" style="width:${fillPct}%"></div></div>
                    <span>${fillPct}% full</span>
                </div>
            </div>
            <div class="event-row-right">
                <button class="btn-icon green" title="View Participants" onclick="viewParticipants('${exp._id}', '${exp.title.replace(/'/g,"\\'")}')"><i class="fas fa-users"></i></button>
                <button class="btn-icon" title="Edit Event" onclick="openEditModal('${exp._id}')"><i class="fas fa-edit"></i></button>
                <button class="btn-icon danger" title="Delete Event" onclick="deleteEvent('${exp._id}', '${exp.title.replace(/'/g,"\\'")}')"><i class="fas fa-trash"></i></button>
            </div>
        </div>`;
    }).join("");
}

// ===== Create / Edit Modal =====

function openCreateModal() {
    document.getElementById("modalTitle").textContent = "Create Experience";
    document.getElementById("submitEventBtn").textContent = "Create Experience";
    document.getElementById("eventForm").reset();
    document.getElementById("editId").value = "";
    document.getElementById("statusGroupWrapper").style.display = "none";
    // Set default min date to today
    document.getElementById("fDate").min = new Date().toISOString().split("T")[0];
    document.getElementById("eventModal").style.display = "block";
}

async function openEditModal(id) {
    const exp = allEvents.find(e => e._id === id);
    if (!exp) return;
    document.getElementById("modalTitle").textContent = "Edit Experience";
    document.getElementById("submitEventBtn").textContent = "Save Changes";
    document.getElementById("editId").value = id;
    document.getElementById("fTitle").value = exp.title;
    document.getElementById("fDescription").value = exp.description;
    document.getElementById("fCategory").value = exp.category;
    document.getElementById("fDifficulty").value = exp.difficulty;
    document.getElementById("fLocation").value = exp.location;
    document.getElementById("fDate").value = new Date(exp.date).toISOString().split("T")[0];
    document.getElementById("fTime").value = exp.time;
    document.getElementById("fDuration").value = exp.duration;
    document.getElementById("fMeetingPoint").value = exp.meetingPoint;
    document.getElementById("fPrice").value = exp.price;
    document.getElementById("fCapacity").value = exp.capacity;
    document.getElementById("fIncludes").value = (exp.includes || []).join(", ");
    document.getElementById("fImage").value = exp.image || "";
    document.getElementById("fStatus").value = exp.status;
    document.getElementById("statusGroupWrapper").style.display = "flex";
    document.getElementById("eventModal").style.display = "block";
}

function closeEventModal() {
    document.getElementById("eventModal").style.display = "none";
}

async function submitEvent(e) {
    e.preventDefault();
    const editId = document.getElementById("editId").value;
    const btn = document.getElementById("submitEventBtn");
    btn.disabled = true;
    btn.textContent = "Saving...";

    const payload = {
        title: document.getElementById("fTitle").value,
        description: document.getElementById("fDescription").value,
        category: document.getElementById("fCategory").value,
        difficulty: document.getElementById("fDifficulty").value,
        location: document.getElementById("fLocation").value,
        date: document.getElementById("fDate").value,
        time: document.getElementById("fTime").value,
        duration: document.getElementById("fDuration").value,
        meetingPoint: document.getElementById("fMeetingPoint").value,
        price: document.getElementById("fPrice").value,
        capacity: document.getElementById("fCapacity").value,
        includes: document.getElementById("fIncludes").value,
        image: document.getElementById("fImage").value,
    };

    if (editId) payload.status = document.getElementById("fStatus").value;

    try {
        const url = editId
            ? `${BASE_URL}/api/experiences/${editId}`
            : `${BASE_URL}/api/experiences`;
        const method = editId ? "PUT" : "POST";
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            closeEventModal();
            await loadEvents();
        } else {
            const data = await res.json();
            alert("Failed: " + data.message);
        }
    } catch {
        alert("Server error. Please try again.");
    }
    btn.disabled = false;
    btn.textContent = editId ? "Save Changes" : "Create Experience";
}

async function deleteEvent(id, title) {
    if (!confirm(`Delete "${title}"? All its bookings will also be removed.`)) return;
    try {
        const res = await fetch(`${BASE_URL}/api/experiences/${id}`, {
            method: "DELETE",
            credentials: "include"
        });
        if (res.ok) {
            await loadEvents();
        } else {
            const data = await res.json();
            alert("Delete failed: " + data.message);
        }
    } catch { alert("Server error."); }
}

// ===== Participants Modal =====

async function viewParticipants(expId, title) {
    document.getElementById("participantsModal").style.display = "block";
    document.getElementById("participantsBody").innerHTML = `<div class="loading-state"><i class="fas fa-circle-notch fa-spin"></i> Loading participants...</div>`;
    try {
        const res = await fetch(`${BASE_URL}/api/experiences/${expId}/participants`, { credentials: "include" });
        const bookings = await res.json();
        if (!bookings.length) {
            document.getElementById("participantsBody").innerHTML = `<div class="empty-state" style="padding:40px;"><i class="fas fa-users" style="font-size:36px;display:block;margin-bottom:12px;opacity:0.3;"></i><p>No confirmed bookings yet for this experience.</p></div>`;
            return;
        }
        document.getElementById("participantsBody").innerHTML = bookings.map(b => {
            const user = b.user || {};
            const initial = (user.name || "?").charAt(0).toUpperCase();
            const avatarHtml = user.profilePic
                ? `<img src="${user.profilePic}" alt="${user.name}">`
                : initial;
            const bookedOn = new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
            return `
            <div class="participant-row">
                <div class="participant-avatar">${avatarHtml}</div>
                <div class="participant-info">
                    <strong>${b.name}</strong>
                    <span>${b.email}${b.phone ? " &bull; " + b.phone : ""}</span>
                </div>
                <div class="participant-meta">
                    <strong>${b.participants} spot${b.participants > 1 ? "s" : ""}</strong>
                    <span>₹${b.totalAmount}</span>
                    <span style="margin-top:2px;">${bookedOn}</span>
                </div>
            </div>`;
        }).join("");
    } catch {
        document.getElementById("participantsBody").innerHTML = `<div class="empty-state"><p>Failed to load participants.</p></div>`;
    }
}

init();
