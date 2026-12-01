const express = require("express");
const rateLimit = require("./rateLimit");
const { chat } = require("./chat.controller");

const router = express.Router();
router.post("/", rateLimit, chat);

module.exports = { router };
