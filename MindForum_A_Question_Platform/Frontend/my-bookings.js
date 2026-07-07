const BASE_URL = window.location.hostname.includes("localhost")
    ? "http://localhost:3000"
    : "https://mindforum-a-question-platform.onrender.com";

const CAT_EMOJI = { trekking:"🥾", workshop:"🎨", photography:"📸", cultural:"🎭", other:"✨" };

let allBookings = [];
let bookingToCancel = null;

async function init() {
    try {
        const res = await fetch(`${BASE_URL}/api/user/me`, { credentials: "include" });
        if (!res.ok) { window.location.href = "/login"; return; }
        const user = await res.json();
        const letter = document.getElementById("avatarLetter");
        if (letter) letter.textContent = user.name.charAt(0).toUpperCase();
    } catch { window.location.href = "/login"; return; }
    await loadBookings();
}

async function loadBookings() {
    try {
        const res = await fetch(`${BASE_URL}/api/bookings/my`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed");
        allBookings = await res.json();
        renderBookings(allBookings);
    } catch {
        document.getElementById("bookingsContainer").innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-circle"></i><h3>Failed to load bookings</h3><p>Please refresh the page.</p></div>`;
    }
}

function filterBookings(status, btn) {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    const filtered = status === "all" ? allBookings : allBookings.filter(b => b.status === status);
    renderBookings(filtered);
}

function renderBookings(bookings) {
    const container = document.getElementById("bookingsContainer");
    if (!bookings.length) {
        container.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-ticket-alt"></i>
            <h3>No bookings yet</h3>
            <p>Discover and book amazing local experiences!</p>
            <a href="/browse">Browse Experiences</a>
        </div>`;
        return;
    }
    container.innerHTML = bookings.map(b => {
        const exp = b.experience;
        if (!exp) return "";
        const date = new Date(exp.date);
        const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        const bookedOn = new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        const isCancelled = b.status === "cancelled";
        const cancelBtn = !isCancelled
            ? `<button class="btn-cancel-booking" onclick="openCancelModal('${b._id}')"><i class="fas fa-times"></i> Cancel</button>`
            : "";
        const viewBtn = `<button class="btn-cancel-booking" style="border-color:var(--primary-color);color:var(--primary-color);" onclick="window.location.href='/experience-detail?id=${exp._id}'"><i class="fas fa-eye"></i> View</button>`;
        return `
        <div class="booking-card">
            <div class="booking-card-accent ${b.status}"></div>
            <div class="booking-card-body">
                <div class="booking-top">
                    <div class="booking-title" onclick="window.location.href='/experience-detail?id=${exp._id}'">${CAT_EMOJI[exp.category] || ""} ${exp.title}</div>
                    <span class="booking-status ${b.status}">${b.status}</span>
                </div>
                <div class="booking-meta">
                    <div><i class="fas fa-map-marker-alt"></i>${exp.location}</div>
                    <div><i class="fas fa-calendar"></i>${dateStr} &bull; ${exp.time || ""}</div>
                    <div><i class="fas fa-users"></i>${b.participants} participant${b.participants > 1 ? "s" : ""}</div>
                    <div><i class="fas fa-clock"></i>Booked on ${bookedOn}</div>
                </div>
                <div class="booking-bottom">
                    <div class="booking-id">Booking ID: <strong>${b.bookingId}</strong></div>
                    <div class="booking-amount">₹${b.totalAmount}</div>
                    <div style="display:flex;gap:8px;">${viewBtn}${cancelBtn}</div>
                </div>
            </div>
        </div>`;
    }).join("");
}

function openCancelModal(bookingId) {
    bookingToCancel = bookingId;
    document.getElementById("cancelModal").style.display = "block";
}

async function confirmCancel() {
    if (!bookingToCancel) return;
    const btn = document.getElementById("confirmCancelBtn");
    btn.disabled = true;
    btn.textContent = "Cancelling...";
    try {
        const res = await fetch(`${BASE_URL}/api/bookings/${bookingToCancel}`, {
            method: "DELETE",
            credentials: "include"
        });
        if (res.ok) {
            document.getElementById("cancelModal").style.display = "none";
            bookingToCancel = null;
            await loadBookings();
        } else {
            const data = await res.json();
            alert("Failed: " + data.message);
        }
    } catch {
        alert("Server error. Please try again.");
    }
    btn.disabled = false;
    btn.textContent = "Yes, Cancel";
}

init();
