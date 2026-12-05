const express = require('express')
const mongoose = require('mongoose')
const db = require('./connection')
const bodyparser = require('body-parser')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const cors = require('cors')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const crypto = require('crypto')
const UserModel = require('./Models/UserModel')
const MedicineModel = require('./Models/MedicineModel')
const OrderModel = require("./Models/OrderModel");
const ComplainModel = require("./Models/ComplainModel");


db
const app = express()
app.use(bodyparser.json())
app.use(cors())

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
    throw new Error("Set JWT_SECRET before starting the backend.");
}

const uploadsDirectory = path.join(__dirname, "uploads");
fs.mkdirSync(uploadsDirectory, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: uploadsDirectory,
        filename: (req, file, callback) => {
            const extension = {
                "image/jpeg": ".jpg",
                "image/png": ".png",
                "image/webp": ".webp"
            }[file.mimetype];
            callback(null, `${crypto.randomBytes(16).toString("hex")}${extension}`);
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
            return callback(new Error("Only JPG, PNG, or WebP images are allowed."));
        }
        return callback(null, true);
    }
});

app.use("/uploads", express.static(uploadsDirectory));

const authenticate = (req, res, next) => {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : "";

    if (!token) {
        return res.status(401).json({ message: "Please log in to continue." });
    }

    try {
        req.user = jwt.verify(token, jwtSecret);
        return next();
    } catch {
        return res.status(401).json({ message: "Please log in again." });
    }
};

const requireRole = (role) => (req, res, next) => {
    if (req.user.role !== role) {
        return res.status(403).json({ message: "You do not have permission for this action." });
    }
    return next();
};

app.get("/", (req, res) => {
    res.send("Testing Dummy API")
})

app.post("/SignUp", async (req, res) => {
    try {
        const { name, email, contact, password, role } = req.body;
        if (!name || !email || !contact || !password || !["customer", "seller"].includes(role)) {
            return res.status(400).json({ message: "Please fill in all signup details." });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (await UserModel.findOne({ email: normalizedEmail })) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }

        const user = await UserModel.create({
            name: name.trim(),
            email: normalizedEmail,
            contact: String(contact).trim(),
            password: await bcrypt.hash(password, 10),
            role
        });

        return res.status(201).json({
            message: "SignUp Successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                contact: user.contact,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Signup Error:", error);
        return res.status(500).json({ message: "Unable to create account." });
    }
});

app.post("/login", async (req, res) => {
    try {
        const email = typeof req.body.email === "string"
            ? req.body.email.trim().toLowerCase()
            : "";
        const password = req.body.password;
        const user = await UserModel.findOne({ email });
        if (!user || typeof password !== "string" || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Email or password is incorrect." });
        }

        const token = jwt.sign(
            { id: user._id.toString(), name: user.name, role: user.role },
            jwtSecret,
            { expiresIn: "12h" }
        );

        return res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                contact: user.contact,
                role: user.role
            }
        });
    }
    catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({ message: "Unable to log in." });
    }
});

app.post("/add_medicine", authenticate, requireRole("seller"), upload.single("image"), async (req, res) => {
    try {
        const { name, price, stock, category, manufacturer = "", description } = req.body;
        const parsedPrice = Number(price);
        const parsedStock = Number(stock);

        if (
            !name?.trim() ||
            !Number.isFinite(parsedPrice) ||
            parsedPrice <= 0 ||
            !Number.isInteger(parsedStock) ||
            parsedStock < 0 ||
            !category?.trim() ||
            !description?.trim() ||
            !req.file
        ) {
            return res.status(400).json({ message: "Complete all medicine details and upload an image." });
        }

        const medicine = await MedicineModel.create({
            name: name.trim(),
            price: parsedPrice,
            stock: parsedStock,
            category: category.trim(),
            manufacturer: manufacturer.trim(),
            description: description.trim(),
            image: `/uploads/${req.file.filename}`,
            seller_id: req.user.id
        });

        return res.status(201).json(medicine);
    } catch (error) {
        console.error("Add Medicine Error:", error);
        return res.status(500).json({ message: "Unable to add medicine." });
    }
});

app.get("/view_medicine", async (req, res) => {
    try {
        const data = await MedicineModel.find({ stock: { $gt: 0 } }).sort({ createdAt: -1 });
        return res.json(data);
    } catch (error) {
        console.error("View Medicines Error:", error);
        return res.status(500).json({ message: "Unable to load medicines." });
    }
});

app.get("/seller_medicines", authenticate, requireRole("seller"), async (req, res) => {
    try {
        const data = await MedicineModel.find({ seller_id: req.user.id }).sort({ createdAt: -1 });
        return res.json(data);
    } catch (error) {
        console.error("View Seller Medicines Error:", error);
        return res.status(500).json({ message: "Unable to load your medicines." });
    }
});

app.get("/medicine/:id", async (req, res) => {
    try {
        const data = await MedicineModel.findById(req.params.id);
        if (!data) {
            return res.status(404).json({ message: "Medicine not found." });
        }
        return res.json(data);
    } catch (error) {
        return res.status(400).json({ message: "Invalid medicine ID." });
    }
});

app.get("/search_medicine", async (req, res) => {
    try {
        const name = req.query.name;

        if (!name || typeof name !== "string") {
            return res.status(400).send("Medicine name is required");
        }

        const safeName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const data = await MedicineModel.find({
            name: {
                $regex: safeName,
                $options: "i"
            },
            stock: { $gt: 0 }
        });

        return res.status(200).json(data);
    }
    catch (error) {
        console.error("Search Medicines Error:", error);
        return res.status(500).json({ message: "Unable to search medicines." });
    }
});

app.put("/medicine/:id", authenticate, requireRole("seller"), async (req, res) => {
    try {
        const updates = {};
        ["name", "price", "stock", "category", "manufacturer", "description"].forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const medicine = await MedicineModel.findOneAndUpdate(
            { _id: req.params.id, seller_id: req.user.id },
            updates,
            { new: true, runValidators: true }
        );
        if (!medicine) {
            return res.status(404).json({ message: "Medicine not found." });
        }
        return res.json(medicine);
    } catch (error) {
        console.error("Update Medicine Error:", error);
        return res.status(400).json({ message: "Unable to update medicine." });
    }
});

app.delete("/medicine/:id", authenticate, requireRole("seller"), async (req, res) => {
    try {
        const medicine = await MedicineModel.findOneAndDelete({
            _id: req.params.id,
            seller_id: req.user.id
        });
        if (!medicine) {
            return res.status(404).json({ message: "Medicine not found." });
        }
        return res.status(204).end();
    } catch (error) {
        console.error("Delete Medicine Error:", error);
        return res.status(400).json({ message: "Unable to delete medicine." });
    }
});

app.post("/place_order", authenticate, requireRole("customer"), async (req, res) => {
    try {
        const { items, delivery } = req.body;
        if (
            !Array.isArray(items) ||
            items.length === 0 ||
            !delivery?.firstName ||
            !delivery?.lastName ||
            !delivery?.email ||
            !delivery?.contactNumber ||
            !delivery?.address
        ) {
            return res.status(400).json({ message: "Please provide the order and delivery details." });
        }

        const orderGroupId = crypto.randomBytes(12).toString("hex");
        const reserved = [];
        const orders = [];

        try {
            for (const item of items) {
                const quantity = Number(item.quantity);
                if (!Number.isInteger(quantity) || quantity < 1) {
                    throw new Error("Order quantity is invalid.");
                }

                const medicine = await MedicineModel.findOneAndUpdate(
                    { _id: item.id, stock: { $gte: quantity } },
                    { $inc: { stock: -quantity } },
                    { new: true }
                );
                if (!medicine) {
                    throw new Error("A medicine is unavailable or has insufficient stock.");
                }

                reserved.push({ id: medicine._id, quantity });
                orders.push({
                    order_group_id: orderGroupId,
                    customer_id: req.user.id,
                    customer_name: req.user.name,
                    medicine_id: medicine._id.toString(),
                    seller_id: medicine.seller_id.toString(),
                    medicine_name: medicine.name,
                    medicine_image: medicine.image,
                    quantity,
                    price: medicine.price,
                    total_price: medicine.price * quantity,
                    delivery
                });
            }

            const savedOrders = await OrderModel.insertMany(orders);
            return res.status(201).json({
                message: "Order Saved Successfully",
                order_group_id: orderGroupId,
                orders: savedOrders
            });
        } catch (error) {
            await Promise.all(
                reserved.map(({ id, quantity }) =>
                    MedicineModel.updateOne({ _id: id }, { $inc: { stock: quantity } })
                )
            );
            throw error;
        }
    } catch (error) {
        console.error("Place Order Error:", error);
        return res.status(400).json({ message: error.message || "Unable to place order." });
    }
});

app.get("/view_order", authenticate, async (req, res) => {
    try {
        const match = req.user.role === "seller"
            ? { seller_id: req.user.id }
            : { customer_id: req.user.id };
        const data = await OrderModel.aggregate([
            { $match: match },
            { $sort: { order_date: -1 } },
            {
                $group: {
                    _id: "$order_group_id",
                    id: { $first: "$order_group_id" },
                    date: { $first: "$order_date" },
                    status: { $first: "$order_status" },
                    customer: { $first: "$customer_name" },
                    total: { $sum: "$total_price" },
                    products: {
                        $push: {
                            id: "$medicine_id",
                            name: "$medicine_name",
                            image: "$medicine_image",
                            quantity: "$quantity",
                            price: "$total_price"
                        }
                    }
                }
            },
            { $sort: { date: -1 } }
        ]);
        return res.json(data);
    } catch (error) {
        console.error("View Orders Error:", error);
        return res.status(500).json({ message: "Unable to load orders." });
    }
})

app.put("/orders/:id/status", authenticate, requireRole("seller"), async (req, res) => {
    const allowedStatuses = ["Pending", "Processing", "Delivered", "Cancelled"];
    if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid order status." });
    }

    try {
        const result = await OrderModel.updateMany(
            { order_group_id: req.params.id, seller_id: req.user.id },
            { $set: { order_status: req.body.status } }
        );
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: "Order not found." });
        }
        return res.json({ message: "Order status updated." });
    } catch (error) {
        console.error("Update Order Status Error:", error);
        return res.status(500).json({ message: "Unable to update order status." });
    }
});

app.post("/register_complain", authenticate, requireRole("customer"), async (req, res) => {
    try {
        const { complaint_type, order_id = "", subject, description } = req.body;
        if (!complaint_type || !subject || !description) {
            return res.status(400).json({ message: "Please complete all complaint details." });
        }

        const data = await ComplainModel.create({
            customer_id: req.user.id,
            name: req.user.name,
            complaint_type,
            order_id,
            subject,
            description
        });
        return res.status(201).json(data);
    } catch (error) {
        console.error("Register Complaint Error:", error);
        return res.status(500).json({ message: "Unable to submit complaint." });
    }
});

app.get("/view_complain", authenticate, async (req, res) => {
    try {
        const filter = req.user.role === "seller"
            ? {}
            : { customer_id: req.user.id };
        const data = await ComplainModel.find(filter).sort({ createdAt: -1 });
        return res.json(data);
    } catch (error) {
        console.error("View Complaints Error:", error);
        return res.status(500).json({ message: "Unable to load complaints." });
    }
});

app.put("/reply_on_complain/:id", authenticate, requireRole("seller"), async (req, res) => {
    if (typeof req.body.reply !== "string" || !req.body.reply.trim()) {
        return res.status(400).json({ message: "Please enter a reply." });
    }

    try {
        const data = await ComplainModel.findByIdAndUpdate(
            req.params.id,
            { reply: req.body.reply.trim(), status: "Resolved" },
            { new: true, runValidators: true }
        );
        if (!data) {
            return res.status(404).json({ message: "Complaint not found." });
        }
        return res.json(data);
    } catch (error) {
        console.error("Reply Complaint Error:", error);
        return res.status(500).json({ message: "Unable to submit reply." });
    }
});

app.get("/favourites", authenticate, requireRole("customer"), async (req, res) => {
    try {
        const user = await UserModel.findById(req.user.id).populate("favorites");
        return res.json(user.favorites);
    } catch (error) {
        console.error("Load Favourites Error:", error);
        return res.status(500).json({ message: "Unable to load favourites." });
    }
});

app.post("/favourites/:medicineId", authenticate, requireRole("customer"), async (req, res) => {
    try {
        const user = await UserModel.findByIdAndUpdate(
            req.user.id,
            { $addToSet: { favorites: req.params.medicineId } },
            { new: true }
        ).populate("favorites");
        if (!user) {
            return res.status(404).json({ message: "Customer account not found." });
        }
        return res.json(user.favorites);
    } catch (error) {
        console.error("Add Favourite Error:", error);
        return res.status(400).json({ message: "Unable to save favourite." });
    }
});

app.delete("/favourites/:medicineId", authenticate, requireRole("customer"), async (req, res) => {
    try {
        const user = await UserModel.findByIdAndUpdate(
            req.user.id,
            { $pull: { favorites: req.params.medicineId } },
            { new: true }
        ).populate("favorites");
        if (!user) {
            return res.status(404).json({ message: "Customer account not found." });
        }
        return res.json(user.favorites);
    } catch (error) {
        console.error("Remove Favourite Error:", error);
        return res.status(400).json({ message: "Unable to remove favourite." });
    }
});

const startServer = async () => {
    try {
        await mongoose.connection.asPromise();
        app.listen(8084, () => console.log("Pharmacy API listening on port 8084"));
    } catch (error) {
        console.error("MongoDB connection failed:", error);
        process.exitCode = 1;
    }
};

startServer();