const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Movie = require('../models/movies');
const HttpError = require('../models/http-error');
const User = require('../models/users');

const getMoviesById = async (req, res, next) => {
  const movieId = req.params.mid;

  try {
    const movie = await Movie.findById(movieId);
    if (!movie) {
      return next(new HttpError('Could not find a movie for the provided ID', 404));
    }
    res.json({ movie: movie.toObject({ getters: true }) });
  } catch (err) {
    return next(new HttpError('Could not find a movie for the provided ID', 500));
  }
};

const getMoviesByUserID = async (req, res, next) => {
  const userId = req.params.uid;

  try {
    const movies = await Movie.find({ creator: userId });
    if (!movies || movies.length === 0) {
      return next(new HttpError('Could not find movies for the provided user ID', 404));
    }
    res.json({ movies: movies.map(movie => movie.toObject({ getters: true })) });
  } catch (err) {
    return next(new HttpError('Fetching movies failed, please try again later', 500));
  }
};

const createMovie = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (req.file) {
      fs.unlink(req.file.path, err => {
        console.log('Error deleting file:', err);
      });
    }
    return next(new HttpError('Invalid inputs passed', 422));
  }

  const { movie_name, year, description, rating, creator } = req.body;

  if (!req.file) {
    return next(new HttpError('Please upload an image', 422));
  }
  
  // Create correct image path for URL
  const image = req.file.path.replace(/\\/g, '/'); // Replace backslashes with forward slashes
  const imageUrl = `uploads/images/${path.basename(image)}`;

  const createdMovie = new Movie({
    movie_name,
    year,
    description,
    rating,
    image: imageUrl, // Store the URL path
    creator
  });

  try {
    const user = await User.findById(creator);
    if (!user) {
      fs.unlink(image, err => {
        console.log('Error deleting file:', err);
      });
      return next(new HttpError('Could not find user for provided id', 404));
    }

    const sess = await mongoose.startSession();
    sess.startTransaction();
    await createdMovie.save({ session: sess });
    user.movies.push(createdMovie);
    await user.save({ session: sess });
    await sess.commitTransaction();

    res.status(201).json({ movie: createdMovie.toObject({ getters: true }) });
  } catch (err) {
    if (req.file) {
      fs.unlink(req.file.path, err => {
        console.log('Error deleting file:', err);
      });
    }
    return next(new HttpError('Creating movie failed, please try again later', 500));
  }
};

const updatedMovie = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (req.file) {
      fs.unlink(req.file.path, err => {
        console.log('Error deleting file:', err);
      });
    }
    return next(new HttpError('Invalid inputs passed, please check your data', 422));
  }

  const { movie_name, description } = req.body;
  const movieId = req.params.mid;

  try {
    const movie = await Movie.findById(movieId);
    if (!movie) {
      if (req.file) {
        fs.unlink(req.file.path, err => {
          console.log('Error deleting file:', err);
        });
      }
      return next(new HttpError('Could not find movie for the provided ID', 404));
    }

    // If a new image was uploaded
    if (req.file) {
      // Delete the old image if it exists
      if (movie.image) {
        fs.unlink(movie.image, err => {
          if (err) console.log('Error deleting old image:', err);
        });
      }
      // Set the new image path
      movie.image = req.file.path;
    }

    movie.movie_name = movie_name;
    movie.description = description;

    await movie.save();
    res.status(200).json({ movie: movie.toObject({ getters: true }) });
  } catch (err) {
    if (req.file) {
      fs.unlink(req.file.path, err => {
        console.log('Error deleting file:', err);
      });
    }
    return next(new HttpError('Something went wrong, could not update movie', 500));
  }
};

const deleteMovie = async (req, res, next) => {
  const movieId = req.params.mid;

  try {
    const movie = await Movie.findById(movieId).populate('creator');
    if (!movie) {
      return next(new HttpError('Could not find movie for provided id', 404));
    }

    // Delete the image file
    if (movie.image) {
      fs.unlink(movie.image, err => {
        if (err) console.log('Error deleting image:', err);
      });
    }

    const sess = await mongoose.startSession();
    sess.startTransaction();
    await movie.deleteOne({ session: sess });
    movie.creator.movies.pull(movie);
    await movie.creator.save({ session: sess });
    await sess.commitTransaction();

    res.status(200).json({ message: 'Deleted successfully' });
  } catch (err) {
    return next(new HttpError('Something went wrong, could not delete movie', 500));
  }
};

module.exports = {
  getMoviesById,
  getMoviesByUserID,
  createMovie,
  updatedMovie,
  deleteMovie
};