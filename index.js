const express = require('express')
const db = require('./connection')
const bodyparser = require('body-parser')
const path = require('path')
const multer = require('multer')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const cors = require('cors')
const UserModel = require('./Models/UserModel')
const MedicineModel = require('./Models/MedicineModel')
const OrderModel = require('./Models/OrderModel')
const ComplainModel = require('./Models/ComplainModel')

db
const app = express()
app.use(bodyparser.json())
app.use(cors())

const upload = multer({
    storage: multer.diskStorage({
        destination: 'uploads/',
        filename: (req, file, callback) => callback(null, `${Date.now()}${path.extname(file.originalname)}`)
    })
})
app.use('/uploads', express.static('uploads'))

app.get("/", (req, res) => {
    res.send("its dummy api")
});

app.post('/signup', async (req, res) => {
    try {
        const password = req.body.password
        const saltround = 10;
        const newpassword = await bcrypt.hash(password, saltround)
        const data = UserModel({
            name: req.body.name,
            email: req.body.email,
            contact: req.body.contact,
            password: newpassword,
            role: req.body.role
        })
        await data.save()
        res.send("User signup successfully")
    }
    catch (err) {
        res.send(err)
    }
})

app.post('/login', async (req, res) => {
    try {
        const email = req.body.email;
        const password = req.body.password;
        const finduser = await UserModel.findOne({ email: email });
        if (finduser) {
            const comparepassword = await bcrypt.compare(password, finduser.password)
            if (comparepassword) {
                res.send({
                    massage: "user login successfully",
                    role: finduser.role
                })
            }
            else {
                res.send({
                    massage: "password incorrect"
                })
            }
        }
        else {
            res.send({
                massage: "user not found"
            })
        }
    }
    catch (err) {
        res.send(err)
    }
});

app.post("/add_medicine", upload.single('image'), async (req, res) => {
    try {
        const data = new MedicineModel({
            ...req.body,
            image: req.file ? `/uploads/${req.file.filename}` : null
        });
        await data.save();
        res.send("Medicine Added")
    }
    catch (err) {
        res.send(err)
    }
});

app.get("/view_medicine", async (req, res) => {
    try {
        const data = await MedicineModel.find()
        res.send(data)
    }
    catch (err) {
        res.send(err)
    }
});

app.get("/search_medicine", async (req, res) => {
    try {
        const name = req.query.name;
        if (!name || typeof name !== "string") {
            return res.status(400).send("Medicine name is required");
        }
        const data = await MedicineModel.find({
            name: {
                $regex: name,
                $options: "i"
            }
        });
        if (data.length === 0) {
            return res.status(404).send("Medicine not found");
        }
        res.send(data);
    }
    catch (err) {
        res.send(err.message);
    }
});

app.post("/place_order", async (req, res) => {
    const {
        customer_id,
        medicine_id,
        customer_name,
        address,
        quantity,
        price
    } = req.body;
    try {
        const total_price = quantity * price;
        const data = new OrderModel({
            customer_id,
            medicine_id,
            customer_name,
            address,
            quantity,
            price,
            total_price
        });
        await data.save();
        res.send({
            message: "Order Placed Successfully",
            customer_id: data.customer_id,
            medicine_id: data.medicine_id,
            customer_name: data.customer_name,
            address: data.address,
            quantity: data.quantity,
            price: data.price,
            total_price: data.total_price,
            order_date: data.order_date
        });
    }
    catch (error) {
        res.send("Error Placing Order");
    }
});

app.get('/view_order', async (req, res) => {
    try {
        const data = await OrderModel.find();
        res.send(data)

    }
    catch (err) {
        res.send(err)
    }
});

app.post("/add_complain", async (req, res) => {
    try {
        const data = new ComplainModel(req.body);
        await data.save();
        res.send("Complain Added")
    }
    catch (err) {
        res.send(err)
    }
});

app.get('/view_complain', async (req, res) => {
    try {
        const data = await ComplainModel.find();
        res.send(data)
    }
    catch (err) {
        res.send(err)
    }
});

app.put("/reply_complain/:id", async (req, res) => {
    try {
        const com_id = req.params.id
        const data = await ComplainModel.findByIdAndUpdate(com_id, req.body)
        res.send("reply Complain Successfully")
    }
    catch (err) {
        res.send(err)
    }
});

app.get("/view_reply_complain/:id", async (req, res) => {
    try {
        const com_id = req.params.id
        const data = await ComplainModel.findById(com_id)
        res.send(data)
    }
    catch (err) {
        res.send(err)
    }
});
app.listen(8084);