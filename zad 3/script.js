"use strict";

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

    const emptyMsg = document.createElement("p");
    emptyMsg.className = "filter-empty";
    emptyMsg.textContent = "Brak umiejętności pasujących do wyszukiwania.";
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
        const mark = document.createElement("mark");
        mark.textContent = text.slice(index, index + query.length);
        li.append(mark, text.slice(index + query.length));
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

        const body = document.createElement("div");
        body.className = "section-body";
        body.id = `section-body-${i}`;
        while (heading.nextSibling) {
            body.append(heading.nextSibling);
        }
        section.append(body);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "section-toggle";
        button.setAttribute("aria-expanded", "true");
        button.setAttribute("aria-controls", body.id);
        button.textContent = heading.textContent;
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
    skillFilter();
    collapSections();
});