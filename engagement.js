// Supabase connection

const SUPABASE_URL =
    "https://haavbgwbrftqfutcfrgq.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_L0T65oi4lnF8baOwBlGctA_5BwPgmlI";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const ARTICLE_ID = document.body.dataset.articleId || "twenties";

// Create a unique visitor ID

let visitorId = localStorage.getItem("voidpearl_visitor");

if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem("voidpearl_visitor", visitorId);
}

// Get HTML elements

const likeButton = document.getElementById("like-button");
const likeCount = document.getElementById("like-count");

const commentForm = document.getElementById("comment-form");
const commentInput = document.getElementById("comment-input");
const commentStatus = document.getElementById("comment-status");
const commentsList = document.getElementById("comments-list");

// Load existing likes

// Load existing likes

async function loadLikes() {

    const { data: count, error } = await db.rpc(
        "get_like_count",
        { p_article_id: ARTICLE_ID }
    );

    if (!error) {
        likeCount.textContent = count ?? 0;
    } else {
        console.error("Error loading likes:", error);
    }

    const { data: liked, error: likedError } = await db.rpc(
        "has_liked",
        {
            p_article_id: ARTICLE_ID,
            p_visitor_id: visitorId
        }
    );

    if (!likedError && liked) {
        likeButton.classList.add("liked");
        likeButton.disabled = true;
    }
}

// Save a new like

likeButton.addEventListener("click", async () => {

    likeButton.disabled = true;

    try {
        const { error } = await db
            .from("likes")
            .insert({
                article_id: ARTICLE_ID,
                visitor_id: visitorId
            });

        if (error && error.code !== "23505") {
            throw error;
        }

        likeButton.classList.add("liked");

        await loadLikes();

    } catch (error) {
        console.error("Error saving like:", error);
        likeButton.disabled = false;

        alert("Something went wrong. Please try again.");
    }
});

// Submit anonymous comments

commentForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const content = commentInput.value.trim();

    if (!content) {
        commentStatus.textContent =
            "Please leave a little thought before submitting. ♡";
        return;
    }

    const token = window.turnstile?.getResponse();

    if (!token) {
        commentStatus.textContent =
            "Please complete the verification.";
        return;
    }

    const submitButton = commentForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;

    commentStatus.textContent =
        "Sending your thoughts...";

    try {

        const { data, error } = await db.functions.invoke(
            "Submit-comment",
            {
                body: {
                    article_id: ARTICLE_ID,
                    content: content,
                    token: token
                }
            }
        );

        if (error || !data?.success) {
            throw new Error("Submission failed.");
        }

    } catch (error) {

        console.error("Comment submission error:", error);

        commentStatus.textContent =
            "Unable to confirm submission. Please refresh and check before trying again.";

        return;

    } finally {

        window.turnstile?.reset();
        submitButton.disabled = false;

    }

    commentInput.value = "";
    commentStatus.textContent = "";

    const popup = document.getElementById("thank-you-popup");

    if (popup && !popup.open) {
        popup.showModal();
    }

    await loadComments();

});

// Display approved comments

async function loadComments() {

    const { data, error } = await db
        .from("comments")
        .select("content, created_at")
        .eq("article_id", ARTICLE_ID)
        .eq("approved", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading comments:", error);
        return;
    }

    commentsList.replaceChildren();

    data.forEach(comment => {

        const card = document.createElement("div");
        card.className = "reader-comment";

        const author = document.createElement("strong");
        author.textContent = "A fellow reader ♡";

        const message = document.createElement("p");
        message.textContent = comment.content;

        card.append(author, message);

        commentsList.appendChild(card);

    });
}

// Initialize engagement features

loadLikes();
loadComments();

console.log("Void_Pearl engagement system initialized.");
