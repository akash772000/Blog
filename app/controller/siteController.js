const mongoose = require('mongoose');
const userModel = require('../models/User');
const categoryModel = require('../models/Category');
const newsModel = require('../models/News');
const commentModel = require('../models/Comment');
const settingModel = require('../models/setting');
const paginate = require('../helper/paginate');
const createError = require('../helper/error-message');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Article = require('../models/News');
const Category = require('../models/Category');

class siteController {

    // Homepage: show only approved news
    async index(req, res) {
        const paginatedNews = await paginate(
            newsModel,
            { approved: true }, // ✅ only approved articles
            req.query,
            {
                populate: [
                    { path: 'category', select: 'name slug' },
                    { path: 'author', select: 'fullname' }
                ],
                sort: '-createdAt'
            }
        );

        res.render('index', { paginatedNews, query: req.query });
    }

    // Articles by category: only approved
    async articleByCategories(req, res, next) {
        const category = await categoryModel.findOne({ slug: req.params.name });
        if (!category) return next(createError('Category not found', 404));

        const paginatedNews = await paginate(
            newsModel,
            { category: category._id, approved: true }, // ✅ only approved
            req.query,
            {
                populate: [
                    { path: 'category', select: 'name slug' },
                    { path: 'author', select: 'fullname' }
                ],
                sort: '-createdAt'
            }
        );

        res.render('category', { paginatedNews, category, query: req.query });
    }

    // Single article: only if approved
    async singleArticle(req, res, next) {
        const singleNews = await newsModel.findOne({ _id: req.params.id, approved: true })
            .populate('category', { name: 1, slug: 1 })
            .populate('author', 'fullname');
        if (!singleNews) return next(createError('Article not found or not approved', 404));

        const comments = await commentModel.find({ article: req.params.id, status: 'approved' })
            .sort('-createdAt');

        res.render('single', { singleNews, comments, query: req.query });
    }

    // Search: only approved articles
    async search(req, res) {
        const searchQuery = req.query.search;

        const paginatedNews = await paginate(
            newsModel,
            {
                approved: true, // ✅ only approved
                $or: [
                    { title: { $regex: searchQuery, $options: 'i' } },
                    { content: { $regex: searchQuery, $options: 'i' } }
                ]
            },
            req.query,
            {
                populate: [
                    { path: 'category', select: 'name slug' },
                    { path: 'author', select: 'fullname' }
                ],
                sort: '-createdAt'
            }
        );

        res.render('search', { paginatedNews, searchQuery, query: req.query });
    }

    // Author page: only approved articles
    async author(req, res, next) {
        const author = await userModel.findById(req.params.id);
        if (!author) return next(createError('Author not found', 404));

        const paginatedNews = await paginate(
            newsModel,
            { author: req.params.id, approved: true }, // ✅ only approved
            req.query,
            {
                populate: [
                    { path: 'category', select: 'name slug' },
                    { path: 'author', select: 'fullname' }
                ],
                sort: '-createdAt'
            }
        );

        res.render('author', { paginatedNews, author, query: req.query });
    }

    // Add comment (status logic depends on your comment model)
    async addComment(req, res, next) {
        try {
            const { name, email, content } = req.body;
            const comment = new commentModel({ name, email, content, article: req.params.id });
            await comment.save();
            res.redirect(`/single_article/${req.params.id}`);
        } catch (error) {
            return next(createError('Error adding comment', 500));
        }
    }


 


    

}

module.exports = new siteController();
