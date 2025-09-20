const mongoose = require('mongoose');
const userModel = require('../models/User');
const categoryModel = require('../models/Category');
const newsModel = require('../models/News');
const commentModel = require('../models/Comment');
const settingModel = require('../models/setting');
const paginate = require('../helper/paginate');
const createError = require('../helper/error-message');

class siteController {

    async index(req, res) {

        const paginatedNews = await paginate(newsModel, {},
            req.query, {
            populate: [
                { path: 'category', select: 'name slug' },
                { path: 'author', select: 'fullname' }
            ],
            sort: '-createdAt'
        })

        // res.json({ paginatedNews })
        res.render('index', { paginatedNews, query: req.query })


    }
    async articleByCategories(req, res,next) {
        const category = await categoryModel.findOne({ slug: req.params.name });
        if (!category) return next(createError('Category not found', 404));
        //  const news= await newsModel.find().populate('category',{name:1,slug:1}).populate('author','fullname').sort({createdAt:-1});
        const paginatedNews = await paginate(newsModel, { category: category._id },
            req.query, {
            populate: [
                { path: 'category', select: 'name slug' },
                { path: 'author', select: 'fullname' }
            ],
            sort: '-createdAt'
        })

        res.render('category', { paginatedNews, category, query: req.query })
    }
    async singleArticle(req, res,next) {
        const singleNews = await newsModel.findById(req.params.id).populate('category', { name: 1, slug: 1 }).populate('author', 'fullname').sort({ createdAt: -1 });
        // res.json(news)
        // res.render('index',{news});
        if (!singleNews) return next(createError('Article not found', 404));

        // get all comments related to this article
        const comments = await commentModel.find({ article: req.params.id, status: 'approved' })
            .sort('-createdAt')

        res.render('single', { singleNews,comments, query: req.query });
        // res.json({ singleNews, comments });
    }
    async serach(req, res) {
        const searchQuery = req.query.search;
        //   const news= await newsModel.find({$or:[{title:{$regex:seachQuery,$options:"i"}},{content:{$regex:seachQuery,$options:"i"}}]}).populate('category',{name:1,slug:1}).populate('author','fullname').sort({createdAt:-1});
        const paginatedNews = await paginate(newsModel, {
            $or: [
                { title: { $regex: searchQuery, $options: 'i' } },
                { content: { $regex: searchQuery, $options: 'i' } }
            ]
        },
            req.query, {
            populate: [
                { path: 'category', select: 'name slug' },
                { path: 'author', select: 'fullname' }
            ],
            sort: '-createdAt'
        })


        res.render('search', { paginatedNews, searchQuery, query: req.query })
    }
    async author(req, res,next) {
        const author = await userModel.findById(req.params.id);
        if (!author) return next(createError('Author not found', 404));
        // const news= await newsModel.find({author:req.params.id}).populate('category',{name:1,slug:1}).populate('author','fullname').sort({createdAt:-1});
        // res.json(news)
        // res.render('index',{news});
        const paginatedNews = await paginate(newsModel, { author: req.params.id },
            req.query, {
            populate: [
                { path: 'category', select: 'name slug' },
                { path: 'author', select: 'fullname' }
            ],
            sort: '-createdAt'
        })


        res.render('author', { paginatedNews, author, query: req.query })

        // res.render('author', { news, author, news });
    }
    async addcomment(req, res) {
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