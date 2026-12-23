import express from "express";
import { listCatalogue } from "../services/productService.js";

const router = express.Router();

// get all products that can be borrowed, open to everyone
router.get("/", async (req, res) => {
    const products = await listCatalogue();
    res.status(200).json({ ok: true, success: true, count: products.length, data: products });
});

export default router;
