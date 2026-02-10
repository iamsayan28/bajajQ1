require("dotenv").config();

const express = require("express");
const axios = require("axios");
const helmet = require("helmet");
const cors = require("cors");
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10kb" }));

const EMAIL = process.env.EMAIL;
const success = (data) => ({
    is_success: true,
    official_email: EMAIL,
    data});

const fail = (res, code, msg) =>
    res.status(code).json({
    is_success: false,
    official_email: EMAIL,
    error: msg});

const isInt = (n) => Number.isInteger(n);
const gcd = (a, b) => (!b ? a : gcd(b, a % b));

const hcfArr = (arr) =>
    arr.reduce((acc, val) => gcd(acc, val));

const lcm = (a, b) => (a * b) / gcd(a, b);
const lcmArr = (arr) =>
    arr.reduce((acc, val) => lcm(acc, val));

const isPrime = (n) => {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++)
    if (n % i === 0) return false;
    return true;
};

const fibonacci = (n) => {
    const seq = [0, 1];
    for (let i = 2; i <= n; i++)
    seq[i] = seq[i - 1] + seq[i - 2];
    return seq.slice(0, n);
};

async function aiAnswer(question) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const body = {
    contents: [{
        parts: [{ text: `Answer in ONE word only: ${question}` }]
    }]
    };

    const r = await axios.post(url, body);

    return (
    r.data.candidates?.[0]?.content?.parts?.[0]?.text
        ?.trim()
        ?.split(/\s+/)[0] || "Unknown"
    );
}

// routes
app.get("/health", (_, res) =>{
    res.json({
        is_success: true,
        official_email: EMAIL
    });
});

app.post("/bfhl", async (req, res) => {
try {
    const keys = Object.keys(req.body);

    if (keys.length !== 1)
        return fail(res, 400, "Exactly one operation required");

    const key = keys[0];
    const val = req.body[key];

    switch (key) {
        case "fibonacci":
        if (!isInt(val) || val < 0 || val > 1000)
            return fail(res, 400, "Invalid fibonacci input");
        return res.json(success(fibonacci(val)));

        case "prime":
        if (!Array.isArray(val) || !val.every(isInt))
            return fail(res, 400, "Invalid prime array");
        return res.json(success(val.filter(isPrime)));

        case "hcf":
        if (!Array.isArray(val) || val.length === 0 || !val.every(isInt))
            return fail(res, 400, "Invalid hcf input");
        return res.json(success(hcfArr(val)));

        case "lcm":
        if (!Array.isArray(val) || val.length === 0 || !val.every(isInt))
            return fail(res, 400, "Invalid lcm input");
        return res.json(success(lcmArr(val)));

        case "AI":
        if (typeof val !== "string" || !val.trim())
            return fail(res, 400, "Invalid AI question");
        const ans = await aiAnswer(val);
        return res.json(success(ans));

        default:
        return fail(res, 400, "Unknown operation");
    }
    } catch (err) {
    console.error(err);
    return fail(res, 500, "Internal server error");
    }
});
app.listen(process.env.PORT, () =>
    console.log(`Server running on ${process.env.PORT}`)
);