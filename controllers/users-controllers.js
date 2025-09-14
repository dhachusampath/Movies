// controllers/users-controllers.js
const { validationResult } = require("express-validator");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const HttpError = require("../models/http-error");
const User = require("../models/users");

const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}, "-password").populate("movies");
    res.json({ users: users.map((user) => user.toObject({ getters: true })) });
  } catch (err) {
    return next(
      new HttpError("Fetching users failed, please try again later", 500)
    );
  }
};

const signup = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        console.log("Error deleting file:", err);
      });
    }
    return next(
      new HttpError("Invalid inputs passed please check your data", 422)
    );
  }

  const { name, email, password } = req.body;

  // Check if file was uploaded
  if (!req.file) {
    return next(new HttpError("Please upload a profile image", 422));
  }

  // Create correct image path for URL
  const image = req.file.path.replace(/\\/g, "/"); // Replace backslashes with forward slashes
  const imageUrl = `uploads/images/${path.basename(image)}`;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email: email });
    if (existingUser) {
      fs.unlink(req.file.path, (err) => {
        console.log("Error deleting file:", err);
      });
      return next(
        new HttpError("User already exists, please login instead", 422)
      );
    }

    const createdUser = new User({
      name,
      email,
      image: imageUrl, // Store the URL path, not filesystem path
      password,
      movies: [],
    });

    await createdUser.save();

    res.status(201).json({
      user: createdUser.toObject({ getters: true }),
      message: "User created successfully!",
    });
  } catch (err) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        console.log("Error deleting file:", err);
      });
    }
    return next(new HttpError("Signup failed, please try again later", 500));
  }
};

const login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email: email });
    if (!existingUser || existingUser.password !== password) {
      return next(
        new HttpError("Invalid credentials, could not log you in", 401)
      );
    }

    res.json({
      message: "Logged in!",
      user: existingUser.toObject({ getters: true }),
    });
  } catch (err) {
    return next(new HttpError("Log in failed, please try again later", 500));
  }
};

exports.getUsers = getUsers;
exports.signup = signup;
exports.login = login;
