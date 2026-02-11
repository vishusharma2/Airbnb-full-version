const { check, validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const User = require("../models/user");
exports.getLogin = (req, res, next) => {
  res.render("auth/login", {
    pageTitle: "Login",
    currentPage: "Login",
    isLoggedIn: false,
    errors: [],
    oldInput: {email:""},
    user: {},
  });
};

exports.getSignUp = (req, res, next) => {
  res.render("auth/signup", {
    pageTitle: "Sign Up",
    currentPage: "Sign Up",
    isLoggedIn: false,
    errors: [],
    oldInput: { fname: "", lname: "", email: "", userType: "" },
    user: {},
  });
};

exports.postSignUp = [
  check("fname")
    .trim()
    .isLength({ min: 2 })
    .withMessage("First name should be atleast 2 character long")
    .matches(/^[A-Za-z\s]+$/)
    .withMessage("First name should only contains Alphabets"),

  check("lname")
    .matches(/^[A-Za-z\s]*$/)
    .withMessage("last name should only contains Alphabets"),

  check("email")
    .isEmail()
    .withMessage("Please enter a valid email")
    .normalizeEmail(),

  check("password")
    .isLength({ min: 8 })
    .withMessage("Password should be 8 character long")
    .matches(/[A-Z]/)
    .withMessage("Password must contain atleast one uppercase letter")
    .matches(/[a-z]/)
    .withMessage("Password must contain atleast one lowercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain atleast one number")
    .matches(/[!@#$%^&*]/)
    .withMessage("Password must contains atleast special character")
    .trim(),

  check("confirmPassword")
    .trim()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Password does not matched");
      }
      return true;
    }),

  check("userType")
    .notEmpty()
    .withMessage("Please select a user type")
    .isIn((['guest', 'host']))
    .withMessage("Invalid user Typr"),

  check("terms")
    .notEmpty()
    .withMessage("Please accept terms and conditions")
    .custom((value, { req }) => {
      if (value !== "on") {
        throw new Error("Please accepts terms and condition");
      }
      return true;
    }),

  (req, res, next) => {
    // final handler middleware
    const { fname, lname, email, password, userType } = req.body;
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(422).render("auth/signup", {
        pageTitle: "Signup",
        currentPage: "signup",
        isLoggedIn: false,
        errors: errors.array().map(err => err.msg),
        oldInput: { fname, lname, email, password, userType },
        user: {},
      });
    }

    bcrypt.hash(password,12)
    .then(hashedPasssword => {
      const user = new User({fname,lname,email,password: hashedPasssword,userType});
      return user.save();
    }).then(()=>{
      res.redirect("/login");
    })
    .catch(err =>{
      return res.status(422).render("auth/signup",{
        pageTitle: "Sign Up",
        currentPage: "Sign Up",
        isLoggedIn: false,
        errors: [err.message],
        oldInput: { fname: "", lname: "", email: "", userType: "" },
        user: {},
      })
    });
  }
]

exports.postLogin = async(req, res, next) => {
  try {
    const {email , password} = req.body;
    const user = await User.findOne({email});
    if(!user){
      return res.status(422).render("auth/login",{
        pageTitle: "Login",
        currentPage: "login",
        isLoggedIn: false,
        errors: ["User does not exist"],
        oldInput: {email},
        user: {},
      })
    }

    const isMatch = await bcrypt.compare(password,user.password);
    if(!isMatch){
      return res.status(422).render("auth/login",{
        pageTitle: "Login",
        currentPage: "login",
        isLoggedIn: false,
        errors: ["Invalid password"],
        oldInput: {email},
        user: {},
      })
    }

    req.session.isLoggedIn = true;
    req.session.user = user;
    res.redirect("/")
  } catch(err) {
    console.log("Error during login:", err);
    res.status(500).render("auth/login",{
      pageTitle: "Login",
      currentPage: "login",
      isLoggedIn: false,
      errors: ["Something went wrong. Please try again."],
      oldInput: {email: req.body.email},
      user: {},
    })
  }
}

exports.postLogout = (req, res, next) => {
  req.session.destroy(() => {
    res.redirect("/login")
  })
}

