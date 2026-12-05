const express = require('express')
const db = require('./connection')
const bodyparser = require('body-parser')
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

app.get("/", (req, res) => {
    res.send("its dummy api")
}),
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
app.post("/add_medicine", async (req, res) => {
    try{
        const data = new MedicineModel(req.body);
        await data.save();
        res.send("Medicine Added")
    }
    catch(err){
        res.send(err)
    }
})
app.get("/view_medicine", async(req, res)=>{
     try{
         const data = await MedicineModel.find()

         res.send(data)
     }
     catch (err){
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

        res.status(200).send(data);
    }
    catch (err) {
        res.status(500).send(err.message);
    }
});
app.post("/place_order", async (req, res) => {
    const {
        customer_id,
        medicine_id,
        medicine_name,
        quantity,
        price
    } = req.body;

    try {
        const total_price = quantity * price;

        const data = new OrderModel({
            customer_id,
            medicine_id,
            medicine_name,
            quantity,
            price,
            total_price
        });

        await data.save();

        res.send({
            message: "Order Placed Successfully",
             medicine_name: data.medicine_name,
            quantity: data.quantity,
            total_price: data.total_price,
            order_status: data.order_status,
            order_date: data.order_date
        });
    } 
    catch (error) {
    res.send("Error Placing Order");
}
});
app.get('/view_order', async(req, res)=>{
       try{
            const data = await OrderModel.find();
            res.send(data)

       }
       catch(err){
           res.send(err)
       }

    })

     
app.post("/add_complain", async (req, res) => {
    try{
        const data = new ComplainModel(req.body);
        await data.save();
        res.send("Complain Added")
    }
    catch(err){
        res.send(err)
    }
})
app.get('/view_complain', async(req,res)=>{
      try{
        const data = await ComplainModel.find();
        res.send(data)
      }
      catch(err){
        res.send(err)
      }
})
app.put("/reply_complain/:id", async(req,res)=>{
       try{
              const com_id = req.params.id
              const data = await ComplainModel.findByIdAndUpdate(com_id, req.body)
              res.send("reply Complain Successfully")

       }
       catch(err){
        res.send(err)
       }

}); 
  
app.put("/view_reply_complain", async(req,res)=>{
       try{
             const data = await ComplainModel.find();
             res.send(data)

       }
       catch(err){
        res.send(err)
       }
    });
app.listen(8084);