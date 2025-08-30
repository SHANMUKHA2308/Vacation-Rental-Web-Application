if(process.env.NODE_ENV != "production") {
    require('dotenv').config()
}
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session=require("express-session");
const MongoStore = require('connect-mongo');
const flash=require("connect-flash");
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/user.js');

const listingRouter=require("./routes/listing.js");
const reviewRouter=require("./routes/review.js");
const userRouter=require("./routes/user.js");

const dbUrl=process.env.ATLASDB_URL;

main()
  .then(() => console.log("connected to DB"))
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect(dbUrl);
}

// view engine + middlewares
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "/public")));

const store =  MongoStore.create({
    mongoUrl: dbUrl,
    crypto: {
        secret: process.env.SECRET, 
      },
      touchAfter: 24 * 3600,
});

store.on("error", () => {
    console.log("Error in MONGODB SESSION", err);
});

// Session MiddleWare Define ↓
const sessionOptions={
  store,
  secret:process.env.SECRET,
  resave:false,
  saveUninitialized:true,
  cookie:{
    expires: Date.now()+1000*60*60*24*7,
    maxAge:1000*60*60*24*7,
    httpOnly:true
  }
};
// Home
// app.get("/", (req, res) => {
//   res.send("Hi, I am root");
// });

// Session, Connect-flash Middlewere ↓
app.use(session(sessionOptions));
app.use(flash());

// Passport Middleware ↓
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

// use static serialize and deserialize of model for passport session support
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Connect-flash Define Middlewere ↓
app.use((req,res,next)=>{
  res.locals.success=req.flash("success");
  res.locals.error=req.flash("error");
  res.locals.currUser=req.user;
  next();
});

// Demo Register
// app.get("/demouser", async(req, res) => {
//     let fakeuser = new User ({
//         email: "student@gmail.ocm",
//         username: "student"
//     });
//     let regUser = await User.register(fakeuser, "helloworld");
//     res.send(regUser);
// });

app.get("/", (req, res) => {
  res.redirect("/listings");
});

app.use("/listings",listingRouter);
app.use("/listings/:id/reviews",reviewRouter);
app.use("/",userRouter);

// // 404 handler
// app.all("*", (req, res, next) => {
//   next(new ExpressError(404, "Page not Found!"));
// });

// Error handler
app.use((err, req, res, next) => {
  const { statuscode = 500,message="Something went wrong"} = err;
  // if (!err.message) err.message = "Something went wrong!";
  res.status(statuscode).render("error.ejs",{message});
  // res.status(statuscode).send(err.message);
});

// Start server
app.listen(8080, () => {
  console.log("server is listening on port 8080");
});
