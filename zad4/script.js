"use strict";

function el(tag, options = {}, children = []) {
    const node = document.createElement(tag);
    if (options.className) node.className = options.className;
    if (options.id) node.id = options.id;
    if (options.text !== undefined) node.textContent = options.text;
    if (options.attrs) {
        Object.entries(options.attrs).forEach(([name, value]) => node.setAttribute(name, value));
    }
    children.forEach((child) => node.append(child));
    return node;
}

function createSection(id, title) {
    const section = el("section", { id });
    section.append(el("h2", { text: title }));
    return section;
}

function createDate(datetime, label) {
    return datetime ? el("time", { text: label, attrs: { datetime } }) : document.createTextNode(label);
}

function validateData(data) {
    const required = ["person", "about", "education", "experience", "skills", "languages"];
    const missing = required.filter((key) => !(key in data));
    if (missing.length) {
        throw new Error(`Brak pol w cv.json: ${missing.join(", ")}`);
    }
    ["education", "experience", "skills", "languages", "person.contacts"].forEach((path) => {
        const value = path.split(".").reduce((obj, key) => (obj ? obj[key] : undefined), data);
        if (!Array.isArray(value)) {
            throw new Error(`Pole „${path}” w cv.json musi byc tablica.`);
        }
    });
}

function renderHeader(person) {
    document.getElementById("cv-name").textContent = person.name;
    document.getElementById("cv-role").textContent = person.role;
    document.title = `CV – ${person.name}`;

    const address = document.getElementById("cv-contacts");
    address.replaceChildren();
    person.contacts.forEach((contact) => {
        const link = el("a", { text: contact.text, attrs: { href: contact.href } });
        address.append(el("span", {}, [`${contact.label}: `, link]));
    });
}

function renderAbout(text) {
    const section = createSection("o-mnie", "O mnie");
    section.append(el("p", { text }));
    return section;
}

function renderEntry(entry) {
    const period = el("p");
    period.append(`${entry.place}, `, createDate(entry.from, entry.fromLabel), " – ", createDate(entry.to, entry.toLabel));

    const article = el("article", {}, [el("h3", { text: entry.title }), period]);

    if (entry.description) {
        article.append(el("p", { text: entry.description }));
    }
    if (Array.isArray(entry.tasks) && entry.tasks.length) {
        const list = el("ul");
        entry.tasks.forEach((task, i) => {
            const end = i === entry.tasks.length - 1 ? "." : ",";
            list.append(el("li", { text: task + end }));
        });
        article.append(list);
    }
    return el("li", {}, [article]);
}

function renderTimeline(id, title, entries) {
    const section = createSection(id, title);
    const list = el("ol");
    entries.forEach((entry) => list.append(renderEntry(entry)));
    section.append(list);
    return section;
}

function renderSkills(skills) {
    const section = createSection("umiejetnosci", "Umiejetnosci");

    const input = el("input", {
        id: "skill-filter",
        attrs: { type: "search", placeholder: "np. Linux, Python…" },
    });
    section.append(el("label", { className: "filter", attrs: { for: "skill-filter" } }, ["Filtruj umiejetnosci:", input]));

    const list = el("ul", { id: "skill-list" });
    skills.forEach((group) => {
        list.append(el("li", { text: `${group.category}: ${group.items.join(", ")}` }));
    });
    section.append(list);
    return section;
}

function renderLanguages(languages) {
    const section = createSection("jezyki", "Jezyki obce");
    const list = el("ul");
    languages.forEach((lang) => list.append(el("li", { text: `${lang.name} – poziom ${lang.level}` })));
    section.append(list);
    return section;
}

function renderCV(data) {
    renderHeader(data.person);

    const main = document.getElementById("cv-content");
    main.append(
        renderAbout(data.about),
        renderTimeline("wyksztalcenie", "Wyksztalcenie", data.education),
        renderTimeline("doswiadczenie", "Doswiadczenie zawodowe", data.experience),
        renderSkills(data.skills),
        renderLanguages(data.languages)
    );
}

function showStatus(message, type) {
    const status = document.getElementById("status");
    status.replaceChildren(message);
    status.className = `status status--${type}`;
    status.hidden = false;
    return status;
}

function hideStatus() {
    document.getElementById("status").hidden = true;
}

async function loadCV() {
    showStatus("ladowanie danych CV", "loading");
    document.querySelectorAll("#cv-content section").forEach((s) => s.remove());

    try {
        const response = await fetch("./cv.json");
        if (!response.ok) {
            throw new Error(`Blad HTTP ${response.status} (${response.statusText || "brak opisu"}).`);
        }

        let data;
        try {
            data = await response.json();
        } catch (parseError) {
            throw new Error("Plik cv.json zawiera niepoprawny JSON.");
        }

        validateData(data);
        renderCV(data);
        hideStatus();
        skillFilter();
        collapSections();
    } catch (error) {
        console.warn("Nie udalo sie wczytac CV:", error);

        const message = error instanceof TypeError
            ? "Nie udalo sie pobrac pliku cv.json."
            : error.message;

        const retry = el("button", { className: "retry", text: "Sprobuj ponownie", attrs: { type: "button" } });
        retry.addEventListener("click", loadCV);

        const status = showStatus(el("strong", { text: "Blad wczytywania danych. " }), "error");
        status.append(message, " ", retry);
    }
}

function themeToggle() {
    const button = document.getElementById("theme-toggle");
    if (!button) return;

    const STORAGE_KEY = "cv-theme";

    function applyTheme(isDark) {
        document.body.classList.toggle("dark", isDark);
        button.textContent = isDark ? "Tryb jasny" : "Tryb ciemny";
        button.setAttribute("aria-pressed", String(isDark));
    }

    let saved = null;
    try {
        saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
        saved = null;
    }
    applyTheme(saved === "dark");

    button.addEventListener("click", () => {
        const isDark = !document.body.classList.contains("dark");
        applyTheme(isDark);
        try {
            localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
        } catch (e) {
            console.log(e);
        }
    });
}

function skillFilter() {
    const input = document.getElementById("skill-filter");
    const list = document.getElementById("skill-list");
    if (!input || !list) return;

    const items = Array.from(list.querySelectorAll("li"));
    items.forEach((li) => {
        li.dataset.text = li.textContent;
    });

    const emptyMsg = el("p", { className: "filter-empty", text: "Brak umiejetnosci pasujacych do wyszukiwania." });
    emptyMsg.hidden = true;
    list.after(emptyMsg);

    function highlight(li, query) {
        const text = li.dataset.text;
        li.textContent = "";
        if (!query) {
            li.textContent = text;
            return;
        }
        const index = text.toLowerCase().indexOf(query);
        li.append(text.slice(0, index));
        li.append(el("mark", { text: text.slice(index, index + query.length) }));
        li.append(text.slice(index + query.length));
    }

    input.addEventListener("input", () => {
        const query = input.value.trim().toLowerCase();
        let visible = 0;

        items.forEach((li) => {
            const match = li.dataset.text.toLowerCase().includes(query);
            li.hidden = !match;
            if (match) {
                visible++;
                highlight(li, query);
            }
        });

        emptyMsg.hidden = visible > 0;
    });
}

function collapSections() {
    const sections = document.querySelectorAll("main section");

    sections.forEach((section, i) => {
        const heading = section.querySelector("h2");
        if (!heading) return;

        const body = el("div", { className: "section-body", id: `section-body-${i}` });
        while (heading.nextSibling) {
            body.append(heading.nextSibling);
        }
        section.append(body);

        const button = el("button", {
            className: "section-toggle",
            text: heading.textContent,
            attrs: { type: "button", "aria-expanded": "true", "aria-controls": body.id },
        });
        heading.textContent = "";
        heading.append(button);

        button.addEventListener("click", () => {
            const expanded = button.getAttribute("aria-expanded") === "true";
            button.setAttribute("aria-expanded", String(!expanded));
            body.hidden = expanded;
            section.classList.toggle("collapsed", expanded);
        });
    });
}

document.addEventListener("DOMContentLoaded", () => {
    themeToggle();
    loadCV();
});