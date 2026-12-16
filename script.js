(() => {
  const USERS_KEY = "workverse-demo-users";
  const SESSION_KEY = "workverse-demo-session";
  const PROFILE_KEY = "workverse-profile";
  const JOBS_KEY = "workverse-applications";
  const LEGACY_KEY = "careertrack-applications";

  const statuses = [
    "Applied",
    "Interview",
    "Offer",
    "Rejected",
    "Withdrawn"
  ];

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  function read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  const currentUser = () => read(SESSION_KEY, null);
  const getUsers = () => read(USERS_KEY, []);

  function getJobs() {
    let jobs = read(JOBS_KEY, null);

    if (!Array.isArray(jobs)) {
      jobs = read(LEGACY_KEY, []);

      if (!Array.isArray(jobs)) {
        jobs = [];
      }

      write(JOBS_KEY, jobs);
    }

    return jobs;
  }

  const setJobs = jobs => write(JOBS_KEY, jobs);

  const today = () => new Date().toISOString().slice(0, 10);

  function initials(name) {
    return (name || "W")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0] || "")
      .join("")
      .toUpperCase() || "W";
  }

  function prettyDate(date) {
    if (!date) return "Date not added";

    const parsed = new Date(`${date}T12:00:00`);

    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric"
        });
  }

  const statusClass = status =>
    "status-" +
    String(status || "applied")
      .toLowerCase()
      .replace(/[^a-z]+/g, "-");

  function showMessage(element, message, isError = false) {
    if (!element) return;

    element.textContent = message;
    element.style.color = isError ? "#b94355" : "#16845b";
  }

  function requireLogin() {
    if (document.body.classList.contains("auth-page")) {
      return;
    }

    if (!currentUser()) {
      location.replace("login.html");
    }
  }

  function refreshUserBits() {
    const user = currentUser();
    const profile = read(PROFILE_KEY, {});
    const name = profile.name || user?.name || "WorkVerse User";

    $$("[data-user-name]").forEach(element => {
      element.textContent = name;
    });

    $$("[data-user-email]").forEach(element => {
      element.textContent =
        profile.email || user?.email || "Local demo account";
    });

    $$("[data-user-initials]").forEach(element => {
      element.textContent = initials(name);
    });

    const nameInput = $("#profile-name");
    const emailInput = $("#profile-email");

    if (nameInput && !nameInput.value) {
      nameInput.value = profile.name || user?.name || "";
    }

    if (emailInput && !emailInput.value) {
      emailInput.value = profile.email || user?.email || "";
    }

    ["location", "goal", "bio"].forEach(key => {
      const input = $(`#profile-${key}`);

      if (input && !input.value) {
        input.value = profile[key] || "";
      }
    });
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    location.href = "login.html";
  }

  $$("[data-logout]").forEach(button => {
    button.addEventListener("click", logout);
  });

  if ($("#auth-form")) {
    if (currentUser()) {
      location.replace("index.html");
    }

    let mode = "login";

    const form = $("#auth-form");
    const nameField = $("#name-field");
    const nameInput = $("#full-name");
    const heading = $("#auth-heading");
    const description = $("#auth-description");
    const submit = $("#auth-submit");
    const passwordInput = $("#password");
    const message = $("#auth-message");

    $$("[data-auth-mode]").forEach(tab => {
      tab.addEventListener("click", () => {
        mode = tab.dataset.authMode;

        $$("[data-auth-mode]").forEach(item => {
          item.classList.toggle("active", item === tab);
        });

        nameField.hidden = mode !== "signup";
        nameInput.required = mode === "signup";

        passwordInput.autocomplete =
          mode === "signup" ? "new-password" : "current-password";

        heading.textContent =
          mode === "signup"
            ? "Create your account."
            : "Welcome back.";

        description.textContent =
          mode === "signup"
            ? "Set up your personal job-search workspace."
            : "Sign in to pick up where your job search left off.";

        submit.textContent =
          mode === "signup" ? "Create account" : "Log in";

        showMessage(message, "");
      });
    });

    form.addEventListener("submit", event => {
      event.preventDefault();

      const email = $("#email").value.trim().toLowerCase();
      const password = passwordInput.value;
      const users = getUsers();

      if (mode === "signup") {
        const name = nameInput.value.trim();

        if (!name) {
          return showMessage(
            message,
            "Enter your name to continue.",
            true
          );
        }

        if (password.length < 6) {
          return showMessage(
            message,
            "Use at least 6 characters for this demo password.",
            true
          );
        }

        if (users.some(user => user.email === email)) {
          return showMessage(
            message,
            "An account with this email already exists. Try logging in.",
            true
          );
        }

        users.push({ name, email, password });

        write(USERS_KEY, users);
        write(SESSION_KEY, { name, email });
        write(PROFILE_KEY, {
          name,
          email,
          location: "",
          goal: "",
          bio: ""
        });

        location.href = "index.html";
      } else {
        const user = users.find(item =>
          item.email === email && item.password === password
        );

        if (!user) {
          return showMessage(
            message,
            "Email or password didn't match. If you're new, create an account first.",
            true
          );
        }

        write(SESSION_KEY, {
          name: user.name,
          email: user.email
        });

        const profile = read(PROFILE_KEY, {});

        if (!profile.email || profile.email === email) {
          write(PROFILE_KEY, {
            ...profile,
            name: profile.name || user.name,
            email
          });
        }

        location.href = "index.html";
      }
    });
  }

  if (!document.body.classList.contains("auth-page")) {
    requireLogin();
    refreshUserBits();

    const pageKey = document.body.dataset.page;

    $$("[data-page]").forEach(link => {
      link.classList.toggle(
        "active",
        link.dataset.page === pageKey
      );
    });
  }

  function renderCompact(job) {
    return `
      <div class="compact-row">
        <div class="company-avatar">
          ${escapeHTML(initials(job.company))}
        </div>
        <div class="compact-main">
          <strong>${escapeHTML(job.role)}</strong>
          <span>
            ${escapeHTML(job.company)} ·
            ${escapeHTML(prettyDate(job.date))}
          </span>
        </div>
        <span class="status-badge ${statusClass(job.status)}">
          ${escapeHTML(job.status)}
        </span>
      </div>
    `;
  }

  function renderJob(job, index) {
    const id = job.id ?? index;

    const link =
      job.link && /^https?:\/\//i.test(job.link)
        ? `<a class="job-link" href="${escapeHTML(job.link)}"
             target="_blank" rel="noopener noreferrer">
             Open job posting ↗
           </a>`
        : "";

    const notes = job.notes
      ? `<p class="notes-line">${escapeHTML(job.notes)}</p>`
      : "";

    const dateLine = job.date
      ? `Applied ${escapeHTML(prettyDate(job.date))}`
      : "Application date not added";

    return `
      <article class="application-card" data-job-id="${escapeHTML(id)}">
        <div class="application-card-main">
          <div class="company-avatar">
            ${escapeHTML(initials(job.company))}
          </div>

          <div class="application-card-info">
            <h3>${escapeHTML(job.role || "Untitled role")}</h3>

            <p class="company-line">
              ${escapeHTML(job.company || "Company not added")} ·
              <span class="status-badge ${statusClass(job.status)}">
                ${escapeHTML(job.status || "Applied")}
              </span>
            </p>

            <p class="meta-line">${dateLine}</p>
            ${link}
            ${notes}
          </div>
        </div>

        <div class="application-card-actions">
          <label class="small muted" for="status-${escapeHTML(id)}">
            Status
          </label>

          <select
            id="status-${escapeHTML(id)}"
            data-change-status="${escapeHTML(id)}"
            aria-label="Update status"
          >
            ${statuses.map(status => `
              <option ${status === job.status ? "selected" : ""}>
                ${status}
              </option>
            `).join("")}
          </select>

          <button
            type="button"
            class="delete-button"
            data-delete-job="${escapeHTML(id)}"
          >
            Delete
          </button>
        </div>
      </article>
    `;
  }

  function bindJobActions() {
    $$("[data-change-status]").forEach(select => {
      select.addEventListener("change", () => {
        const jobs = getJobs();
        const id = select.dataset.changeStatus;

        const job = jobs.find(item => String(item.id) === id);

        if (job) {
          job.status = select.value;
        } else if (jobs[Number(id)]) {
          jobs[Number(id)].status = select.value;
        }

        setJobs(jobs);
        renderAll();
      });
    });

    $$("[data-delete-job]").forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.deleteJob;
        const jobs = getJobs();

        const job = jobs.find(item => String(item.id) === id);

        const filtered = job
          ? jobs.filter(item => String(item.id) !== id)
          : jobs.filter((item, index) => String(index) !== id);

        if (!confirm(
          `Delete ${job?.role || "this application"} at ${job?.company || "this company"}?`
        )) {
          return;
        }

        setJobs(filtered);
        renderAll();
      });
    });
  }

  function renderApplicationPage() {
    const list = $("#application-list");

    if (!list) return;

    const search = ($("#application-search")?.value || "")
      .trim()
      .toLowerCase();

    const filter = $("#application-filter")?.value || "All";
    const jobs = getJobs();

    const visible = jobs
      .map((job, index) => ({ job, index }))
      .filter(({ job }) => {
        const matches =
          `${job.company || ""} ${job.role || ""} ${job.notes || ""}`
            .toLowerCase()
            .includes(search);

        return matches && (filter === "All" || job.status === filter);
      });

    list.innerHTML = visible
      .map(({ job, index }) =>
        renderJob({ ...job, id: job.id ?? index }, index)
      )
      .join("");

    $("#application-empty").hidden = visible.length > 0;

    $("#application-count").textContent =
      `${jobs.length} application${jobs.length === 1 ? "" : "s"}`;

    bindJobActions();
  }

  function renderInterviewOffer(containerId, status, countId, emptyId) {
    const container = $(`#${containerId}`);

    if (!container) return;

    const jobs = getJobs().filter(job => job.status === status);

    container.innerHTML = jobs
      .map((job, index) =>
        renderJob({ ...job, id: job.id ?? index }, index)
      )
      .join("");

    $(`#${countId}`).textContent =
      `${jobs.length} ${status.toLowerCase()}${jobs.length === 1 ? "" : "s"}`;

    $(`#${emptyId}`).hidden = jobs.length > 0;

    bindJobActions();
  }

  function renderOverview() {
    const jobs = getJobs();

    const interviews = jobs.filter(
      job => job.status === "Interview"
    ).length;

    const offers = jobs.filter(
      job => job.status === "Offer"
    ).length;

    const responses = jobs.filter(
      job => ["Interview", "Offer", "Rejected"].includes(job.status)
    ).length;

    const responseRate = jobs.length
      ? Math.round(responses / jobs.length * 100)
      : 0;

    if ($("#stat-total")) {
      $("#stat-total").textContent = jobs.length;
    }

    if ($("#stat-interviews")) {
      $("#stat-interviews").textContent = interviews;
    }

    if ($("#stat-offers")) {
      $("#stat-offers").textContent = offers;
    }

    if ($("#stat-response")) {
      $("#stat-response").textContent = `${responseRate}%`;
    }

    const recent = $("#overview-recent");

    if (recent) {
      recent.innerHTML = [...jobs]
        .slice(-4)
        .reverse()
        .map(renderCompact)
        .join("");

      $("#overview-empty").hidden = jobs.length > 0;
    }
  }

  function renderInsights() {
    const jobs = getJobs();

    const interviews = jobs.filter(
      job => job.status === "Interview"
    ).length;

    const responses = jobs.filter(
      job => ["Interview", "Offer", "Rejected"].includes(job.status)
    ).length;

    if ($("#insight-total")) {
      $("#insight-total").textContent = jobs.length;
    }

    if ($("#insight-response")) {
      $("#insight-response").textContent =
        `${jobs.length ? Math.round(responses / jobs.length * 100) : 0}%`;
    }

    if ($("#insight-interview-rate")) {
      $("#insight-interview-rate").textContent =
        `${jobs.length ? Math.round(interviews / jobs.length * 100) : 0}%`;
    }

    const breakdown = $("#status-breakdown");

    if (breakdown) {
      breakdown.innerHTML = statuses.map(status => {
        const count = jobs.filter(
          job => job.status === status
        ).length;

        const percent = jobs.length
          ? Math.round(count / jobs.length * 100)
          : 0;

        return `
          <div class="breakdown-item">
            <div class="breakdown-label">
              <span>${escapeHTML(status)}</span>
              <span>${count} · ${percent}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${percent}%"></div>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  function renderAll() {
    renderOverview();
    renderApplicationPage();

    renderInterviewOffer(
      "interview-list",
      "Interview",
      "interview-count",
      "interview-empty"
    );

    renderInterviewOffer(
      "offer-list",
      "Offer",
      "offer-count",
      "offer-empty"
    );

    renderInsights();
  }

  const applicationForm = $("#application-form");

  if (applicationForm) {
    const dateInput = $("#date");

    if (dateInput && !dateInput.value) {
      dateInput.value = today();
    }

    applicationForm.addEventListener("submit", event => {
      event.preventDefault();

      const data = new FormData(applicationForm);

      const job = {
        id: crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`,
        company: String(data.get("company")).trim(),
        role: String(data.get("role")).trim(),
        date: String(data.get("date") || ""),
        status: String(data.get("status") || "Applied"),
        link: String(data.get("link") || "").trim(),
        notes: String(data.get("notes") || "").trim(),
        createdAt: new Date().toISOString()
      };

      if (!job.company || !job.role) {
        return showMessage(
          $("#application-message"),
          "Please add both a company and a job title.",
          true
        );
      }

      const jobs = getJobs();
      jobs.push(job);
      setJobs(jobs);

      applicationForm.reset();

      if (dateInput) {
        dateInput.value = today();
      }

      showMessage(
        $("#application-message"),
        "Application added."
      );

      renderAll();
    });
  }


  $("#application-search")?.addEventListener(
    "input",
    renderApplicationPage
  );

  $("#application-filter")?.addEventListener(
    "change",
    renderApplicationPage
  );

  // SETTINGS PAGE: save profile details.
  const profileForm = $("#profile-form");

  if (profileForm) {
    profileForm.addEventListener("submit", event => {
      event.preventDefault();

      const data = new FormData(profileForm);

      const profile = Object.fromEntries(
        ["name", "email", "location", "goal", "bio"].map(key => [
          key,
          String(data.get(key) || "").trim()
        ])
      );

      write(PROFILE_KEY, profile);

      const session = currentUser();

      if (session) {
        write(SESSION_KEY, {
          ...session,
          name: profile.name,
          email: profile.email
        });
      }

      refreshUserBits();

      showMessage(
        $("#profile-message"),
        "Profile saved in this browser."
      );
    });
  }

  if (!document.body.classList.contains("auth-page")) {
    renderAll();
  }
})();
