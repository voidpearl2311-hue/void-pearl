
const SUPABASE_URL = "https://haavbgwbrftqfutcfrgq.supabase.co";

const SUPABASE_KEY = "sb_publishable_L0T65oi4lnF8baOwBlGctA_5BwPgmlI";

const AUTHOR_ID = "cdf851d7-7d64-4896-95e3-622b65b08f6e";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const logoutButton = document.getElementById("logout-button");
const dashboardStatus = document.getElementById("dashboard-status");
const commentsContainer = document.getElementById("admin-comments");


// AUTHOR LOGIN

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const button = loginForm.querySelector("button");

    button.disabled = true;
    loginStatus.textContent = "Opening your little corner...";

    try {

        const { data, error } = await db.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        if (data.user.id !== AUTHOR_ID) {

            await db.auth.signOut();

            loginStatus.textContent =
                "This little corner is reserved for the author.";

            return;
        }

        loginForm.reset();
        loginStatus.textContent = "";

        showDashboard();

    } catch (error) {

        loginStatus.textContent =
            "Unable to sign in. Please check your email and password.";

        console.error(error);

    } finally {

        button.disabled = false;

    }

});


// SHOW DASHBOARD

async function showDashboard() {

    loginSection.hidden = true;
    dashboardSection.hidden = false;
    logoutButton.hidden = false;

    await loadDashboard();

}


// LOAD LIVE STATISTICS AND COMMENTS

async function loadDashboard() {

    dashboardStatus.textContent = "Gathering your little connections...";

    try {

        const { data: authData, error: authError } =
            await db.auth.getUser();

        if (authError || authData.user?.id !== AUTHOR_ID) {
            showLogin();
            return;
        }

        const [likes, comments] = await Promise.all([

            db.from("likes")
                .select("*", {
                    count: "exact",
                    head: true
                }),

            db.from("comments")
                .select("id, article_id, content, created_at, approved", {
                    count: "exact"
                })
                .order("created_at", {
                    ascending: false
                })
                .limit(100)

        ]);

        if (likes.error) throw likes.error;
        if (comments.error) throw comments.error;

        document.getElementById("total-likes").textContent =
            likes.count ?? 0;

        document.getElementById("total-comments").textContent =
            comments.count ?? 0;

        commentsContainer.replaceChildren();

        if (comments.data.length === 0) {

            commentsContainer.textContent =
                "No little conversations yet. Beautiful things take time. ♡";

        }

        comments.data.forEach(comment => {

            const card = document.createElement("div");
            card.className = "comment-card";

            const author = document.createElement("strong");
            author.textContent = "A fellow reader ♡";
            author.style.color = "#687b60";

            const date = document.createElement("p");
            date.style.fontSize = "12px";
            date.style.color = "#899581";

            date.textContent = new Date(
                comment.created_at
            ).toLocaleString("en-IN");

            const article = document.createElement("p");
            article.style.fontSize = "12px";
            article.textContent = "Article: " + comment.article_id;

            const message = document.createElement("p");
            message.textContent = comment.content;

            const visibility = document.createElement("p");
            visibility.style.fontSize = "12px";
            visibility.textContent = comment.approved
                ? "Published"
                : "Hidden";

            const deleteButton = document.createElement("button");

            deleteButton.className = "delete-button";
            deleteButton.textContent = "Delete comment";

            deleteButton.addEventListener("click", () => {
                deleteComment(comment.id, deleteButton);
            });

            card.append(
                author,
                date,
                article,
                message,
                visibility,
                deleteButton
            );

            commentsContainer.appendChild(card);

        });

        dashboardStatus.textContent =
            comments.count > 100
                ? "Showing the latest 100 comments."
                : "";

    } catch (error) {

        console.error(error);

        dashboardStatus.textContent =
            "Unable to load your dashboard. Please try again.";

    }

}


// DELETE COMMENT

async function deleteComment(commentId, button) {

    const confirmed = confirm(
        "Are you sure you want to permanently delete this comment?"
    );

    if (!confirmed) return;

    button.disabled = true;

    try {

        const { data, error } = await db
            .from("comments")
            .delete()
            .eq("id", commentId)
            .select("id");

        if (error) throw error;

        if (!data || data.length !== 1) {
            throw new Error("Comment was not deleted.");
        }

        await loadDashboard();

    } catch (error) {

        console.error(error);

        alert("Unable to delete this comment.");

        button.disabled = false;

    }

}


// REFRESH DASHBOARD

document.getElementById("refresh-button")
    .addEventListener("click", loadDashboard);


// SHOW LOGIN

function showLogin() {

    dashboardSection.hidden = true;
    logoutButton.hidden = true;
    loginSection.hidden = false;

    commentsContainer.replaceChildren();

    document.getElementById("total-likes").textContent = "—";
    document.getElementById("total-comments").textContent = "—";

}


// SIGN OUT

logoutButton.addEventListener("click", async () => {

    const { error } = await db.auth.signOut();

    if (error) {
        alert("Unable to sign out. Please try again.");
        return;
    }

    showLogin();

});


// CHECK EXISTING LOGIN

async function initializeDashboard() {

    const { data, error } = await db.auth.getUser();

    if (!error && data.user?.id === AUTHOR_ID) {

        showDashboard();

    } else {

        showLogin();

    }

}

initializeDashboard();
