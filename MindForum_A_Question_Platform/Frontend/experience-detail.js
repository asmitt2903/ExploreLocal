const BASE_URL = window.location.hostname.includes("localhost")
    ? "http://localhost:3000"
    : "https://mindforum-a-question-platform.onrender.com";

const CAT_EMOJI = { trekking:"🥾", workshop:"🎨", photography:"📸", cultural:"🎭", other:"✨" };
const CAT_BG = { trekking:"cat-trekking", workshop:"cat-workshop", photography:"cat-photography", cultural:"cat-cultural", other:"cat-other" };

const expId = new URLSearchParams(window.location.search).get("id");
let currentExp = null;
let currentUser = null;

async function init() {
    // Load user
    try {
        const res = await fetch(`${BASE_URL}/api/user/me`, { credentials: "include" });
        if (!res.ok) { window.location.href = "/login"; return; }
        currentUser = await res.json();
        const letter = document.getElementById("avatarLetter");
        if (letter) letter.textContent = currentUser.name.charAt(0).toUpperCase();
    } catch { window.location.href = "/login"; return; }

    if (!expId) { window.location.href = "/browse"; return; }
    await loadExperience();
}

async function loadExperience() {
    try {
        const res = await fetch(`${BASE_URL}/api/experiences/${expId}`, { credentials: "include" });
        if (!res.ok) { window.location.href = "/browse"; return; }
        currentExp = await res.json();
        renderDetail(currentExp);
    } catch {
        document.getElementById("detailMain").innerHTML = `<div class="empty-state" style="text-align:center;padding:80px;"><i class="fas fa-exclamation-circle" style="font-size:48px;color:#ccc;display:block;margin-bottom:16px;"></i><p>Failed to load experience. <a href="/browse">Go back</a></p></div>`;
    }
}

function renderDetail(exp) {
    const date = new Date(exp.date);
    const dateStr = date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const confirmedCount = exp.registrations ? exp.registrations.length : 0;
    const spotsLeft = exp.capacity - confirmedCount;
    const isFull = spotsLeft <= 0;
    const isCancelled = exp.status === "cancelled";
    const canBook = !isFull && !isCancelled;

    const orgInitial = exp.organizer?.name?.charAt(0).toUpperCase() || "O";
    const orgAvatarHtml = exp.organizer?.profilePic
        ? `<img src="${exp.organizer.profilePic}" alt="${exp.organizer.name}">`
        : orgInitial;

    const imgSection = exp.image
        ? `<img class="detail-hero-img" src="${exp.image}" alt="${exp.title}">`
        : `<div class="detail-hero-placeholder ${CAT_BG[exp.category] || 'cat-other'}">${CAT_EMOJI[exp.category] || "✨"}</div>`;

    const includesHtml = exp.includes?.length
        ? `<div class="detail-section"><h3>What's Included</h3><ul class="includes-list">${exp.includes.map(i => `<li>${i}</li>`).join("")}</ul></div>`
        : "";

    const meetingHtml = exp.meetingPoint
        ? `<div class="detail-section"><h3><i class="fas fa-map-pin" style="color:#b92b27;margin-right:6px;"></i>Meeting Point</h3><p>${exp.meetingPoint}</p></div>`
        : "";

    const bookingSection = isCancelled
        ? `<div class="fully-booked-msg"><i class="fas fa-ban"></i> This experience has been cancelled.</div>`
        : isFull
        ? `<div class="fully-booked-msg"><i class="fas fa-users-slash"></i> Fully Booked — No spots available.</div>`
        : `<form class="booking-form" onsubmit="submitBooking(event)">
            <div class="form-group">
                <label>Full Name</label>
                <input type="text" id="bName" value="${currentUser.name}" required>
            </div>
            <div class="form-group">
                <label>Email</label>
                <input type="email" id="bEmail" value="${currentUser.email}" required>
            </div>
            <div class="form-group">
                <label>Phone (optional)</label>
                <input type="tel" id="bPhone" placeholder="+91 00000 00000">
            </div>
            <div class="form-group">
                <label>Number of Participants</label>
                <select id="bParticipants" onchange="updateTotal()">
                    ${Array.from({length: Math.min(spotsLeft, 10)}, (_, i) => `<option value="${i+1}">${i+1} person${i>0?'s':''}</option>`).join("")}
                </select>
            </div>
            <div class="total-row">
                <span>Total</span>
                <span id="totalAmount">₹${exp.price}</span>
            </div>
            <button class="btn-book-now" type="submit" id="bookBtn"><i class="fas fa-bolt"></i> Book Now</button>
        </form>`;

    document.getElementById("detailMain").innerHTML = `
    <div class="detail-layout">
        <div class="detail-info">
            ${imgSection}
            <div class="detail-badge-row">
                <span class="exp-badge ${exp.category}">${CAT_EMOJI[exp.category] || ""} ${exp.category}</span>
                <span class="exp-badge ${exp.status}">${exp.status}</span>
                <span class="exp-badge">${exp.difficulty}</span>
            </div>
            <h1 class="detail-title">${exp.title}</h1>
            <div class="detail-meta-grid">
                <div class="detail-meta-item"><i class="fas fa-map-marker-alt"></i><div><strong>Location</strong><span>${exp.location}</span></div></div>
                <div class="detail-meta-item"><i class="fas fa-calendar-alt"></i><div><strong>Date</strong><span>${dateStr}</span></div></div>
                <div class="detail-meta-item"><i class="fas fa-clock"></i><div><strong>Time</strong><span>${exp.time} &bull; ${exp.duration}</span></div></div>
                <div class="detail-meta-item"><i class="fas fa-users"></i><div><strong>Capacity</strong><span>${spotsLeft > 0 ? spotsLeft + " spots left" : "Fully booked"} / ${exp.capacity}</span></div></div>
            </div>
            <div class="detail-section">
                <h3>About This Experience</h3>
                <p>${exp.description}</p>
            </div>
            ${includesHtml}
            ${meetingHtml}
            <div class="detail-section">
                <h3>Hosted By</h3>
                <div class="organizer-card">
                    <div class="organizer-avatar">${orgAvatarHtml}</div>
                    <div class="organizer-info">
                        <h4>${exp.organizer?.name || "Organizer"}</h4>
                        <p>${exp.organizer?.bio || "Experienced local guide and event organizer."}</p>
                    </div>
                </div>
            </div>
        </div>

        <aside class="booking-panel">
            <div class="booking-panel-header">
                <div class="price-big">₹${exp.price}</div>
                <div class="price-label">per person</div>
                <div class="spots-info">${isFull ? "Fully Booked" : spotsLeft + " spot" + (spotsLeft !== 1 ? "s" : "") + " remaining"}</div>
            </div>
            <div class="booking-panel-body">
                ${bookingSection}
            </div>
        </aside>
    </div>`;
}

function updateTotal() {
    if (!currentExp) return;
    const n = parseInt(document.getElementById("bParticipants")?.value || "1");
    const total = document.getElementById("totalAmount");
    if (total) total.textContent = `₹${currentExp.price * n}`;
}

async function submitBooking(e) {
    e.preventDefault();
    const btn = document.getElementById("bookBtn");
    btn.disabled = true;
    btn.innerHTML = `<i class="fas fa-circle-notch fa-spin"></i> Booking...`;
    const participants = parseInt(document.getElementById("bParticipants").value);
    const payload = {
        name: document.getElementById("bName").value,
        email: document.getElementById("bEmail").value,
        phone: document.getElementById("bPhone").value,
        participants
    };
    try {
        const res = await fetch(`${BASE_URL}/api/experiences/${expId}/book`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok) {
            document.getElementById("confirmMessage").textContent =
                `${participants} spot${participants > 1 ? "s" : ""} booked for "${currentExp.title}"`;
            document.getElementById("confirmBookingId").textContent = data.bookingId;
            document.getElementById("confirmModal").style.display = "block";
        } else {
            alert("Booking failed: " + data.message);
            btn.disabled = false;
            btn.innerHTML = `<i class="fas fa-bolt"></i> Book Now`;
        }
    } catch {
        alert("Server error. Please try again.");
        btn.disabled = false;
        btn.innerHTML = `<i class="fas fa-bolt"></i> Book Now`;
    }
}

init();
