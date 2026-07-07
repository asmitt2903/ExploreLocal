const BASE_URL = window.location.hostname.includes("localhost")
    ? "http://localhost:3000"
    : "https://mindforum-a-question-platform.onrender.com";

const CAT_EMOJI = { trekking:"🥾", workshop:"🎨", photography:"📸", cultural:"🎭", other:"✨" };

let allExperiences = [];
let currentCategory = "all";

async function loadUser() {
    try {
        const res = await fetch(`${BASE_URL}/api/user/me`, { credentials: "include" });
        if (!res.ok) { window.location.href = "/login"; return; }
        const user = await res.json();
        const letter = document.getElementById("avatarLetter");
        if (letter) letter.textContent = user.name.charAt(0).toUpperCase();
    } catch { window.location.href = "/login"; }
}

async function loadExperiences(category = "all", search = "") {
    const grid = document.getElementById("experienceGrid");
    grid.innerHTML = `<div class="loading-state"><i class="fas fa-circle-notch fa-spin"></i> Loading experiences...</div>`;
    try {
        let url = `${BASE_URL}/api/experiences?`;
        if (category !== "all") url += `category=${category}&`;
        if (search) url += `search=${encodeURIComponent(search)}&`;
        const res = await fetch(url, { credentials: "include" });
        if (!res.ok) throw new Error("Failed");
        allExperiences = await res.json();
        renderGrid(allExperiences);
    } catch (e) {
        grid.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>Failed to load experiences.</p><small>Please try refreshing.</small></div>`;
    }
}

function renderGrid(experiences) {
    const grid = document.getElementById("experienceGrid");
    document.getElementById("resultsCount").textContent = `${experiences.length} experience${experiences.length !== 1 ? "s" : ""} found`;
    if (!experiences.length) {
        grid.innerHTML = `<div class="empty-state"><i class="fas fa-search"></i><p>No experiences found.</p><small>Try a different category or search term.</small></div>`;
        return;
    }
    grid.innerHTML = experiences.map(exp => {
        const date = new Date(exp.date);
        const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        const confirmedCount = exp.registrations ? exp.registrations.length : 0;
        const spotsLeft = exp.capacity - confirmedCount;
        const spotsClass = spotsLeft <= 0 ? "full" : spotsLeft <= 3 ? "low" : "";
        const spotsText = spotsLeft <= 0 ? "Fully Booked" : spotsLeft <= 3 ? `Only ${spotsLeft} spots left!` : `${spotsLeft} spots available`;
        const imgHtml = exp.image
            ? `<img class="exp-card-img" src="${exp.image}" alt="${exp.title}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
            : "";
        const placeholderHtml = `<div class="exp-card-img-placeholder cat-${exp.category}" style="${exp.image ? 'display:none' : 'display:flex'}">${CAT_EMOJI[exp.category] || "✨"}</div>`;
        return `
        <div class="exp-card" onclick="window.location.href='/experience-detail?id=${exp._id}'">
            ${imgHtml}${placeholderHtml}
            <div class="exp-card-body">
                <div class="exp-card-top">
                    <span class="exp-badge ${exp.category}">${CAT_EMOJI[exp.category] || ""} ${exp.category}</span>
                    <span class="exp-price">₹${exp.price}<span>/person</span></span>
                </div>
                <h3 class="exp-title">${exp.title}</h3>
                <div class="exp-meta">
                    <div><i class="fas fa-map-marker-alt"></i>${exp.location}</div>
                    <div><i class="fas fa-calendar"></i>${dateStr} &bull; ${exp.time}</div>
                    <div><i class="fas fa-clock"></i>${exp.duration}</div>
                </div>
                <div class="exp-footer">
                    <span class="exp-organizer"><i class="fas fa-user"></i> ${exp.organizer?.name || "Organizer"}</span>
                    <span class="exp-spots ${spotsClass}">${spotsText}</span>
                </div>
            </div>
        </div>`;
    }).join("");
}

function filterCategory(el, cat) {
    currentCategory = cat;
    document.querySelectorAll(".cat-chip").forEach(c => c.classList.remove("active"));
    el.classList.add("active");
    const search = document.getElementById("searchInput").value;
    loadExperiences(cat, search);
}

function sortExperiences() {
    const val = document.getElementById("sortSelect").value;
    let sorted = [...allExperiences];
    if (val === "price-low") sorted.sort((a, b) => a.price - b.price);
    else if (val === "price-high") sorted.sort((a, b) => b.price - a.price);
    else sorted.sort((a, b) => new Date(a.date) - new Date(b.date));
    renderGrid(sorted);
}

// Live search with debounce
let searchTimer;
document.getElementById("searchInput").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        loadExperiences(currentCategory, e.target.value.trim());
    }, 400);
});

// Init
loadUser();
loadExperiences();
