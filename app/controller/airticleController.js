const userModel = require('../models/User');
const categoryModel = require('../models/Category');
const newsModel = require('../models/News');
const fs = require('fs');
const path = require('path');
const createError = require('../helper/error-message');
const { validationResult } = require('express-validator');
const striptags = require('striptags');

class ArticleController {

  // GET all articles
  async allArticle(req, res, next) {
    try {
      let articles;
      if (req.role === 'admin') {
        // Admin sees all articles
        articles = await newsModel.find()
          .populate('category', 'name')
          .populate('author', 'fullname')
         
      } else {
        // Author sees only their own articles
        articles = await newsModel.find({ author: req.id })
          .populate('category', 'name')
          .populate('author', 'fullname');
      }
      res.render('admin/articles', { role: req.role, articles });
    } catch (error) {
      next(error);
    }
  }

  // GET Add Article Page
  async addArticlePage(req, res) {
    const categories = await categoryModel.find();
    res.render('admin/articles/create', { role: req.role, categories, errors: [] });
  }

  // POST Add Article
  async addArticle(req, res) {
    const errors = validationResult(req);
    const categories = await categoryModel.find();

    if (!errors.isEmpty()) {
      return res.render('admin/articles/create', {
        categories,
        role: req.role,
        errors: errors.array()
      });
    }

    try {
      const { title, content, category } = req.body;
      const plainContent = striptags(content);

      // ✅ Author articles wait for approval, Admin articles auto-approved
      const approved = req.role === 'admin';

      const article = new newsModel({
        title,
        content: plainContent,
        category,
        author: req.id,
        image: req.file ? req.file.filename : null,
        approved
      });

      await article.save();

      if (req.role === 'author') {
        return res.redirect('/admin/article');
      }

      res.redirect('/admin/article');
    } catch (error) {
      console.error(error);
      res.redirect('/admin/add-article');
    }
  }

  // GET Update Article Page
  async updateArticlePage(req, res, next) {
    const id = req.params.id;

    try {
      const article = await newsModel.findById(id)
        .populate('author', 'fullname')
        .populate('category', 'name');

      if (!article) return next(createError('Article not found', 404));

      // Authors can only edit their own articles
      if (req.role === 'author' && req.id != article.author.id) {
        return next(createError('You are not authorized to edit this article', 401));
      }

      const categories = await categoryModel.find();
      res.render('admin/articles/update', { role: req.role, article, categories, errors: [] });

    } catch (error) {
      next(error);
    }
  }

  // POST Update Article
  async updateArticle(req, res, next) {
    const id = req.params.id;
    const errors = validationResult(req);
    const categories = await categoryModel.find();

    if (!errors.isEmpty()) {
      return res.render('admin/articles/update', {
        article: req.body,
        categories,
        role: req.role,
        errors: errors.array()
      });
    }

    try {
      const article = await newsModel.findById(id);
      if (!article) return next(createError('Article not found', 404));

      // Authors can only update their own articles
      if (req.role === 'author' && req.id != article.author.id) {
        return next(createError('You are not authorized to update this article', 401));
      }

      const { title, content, category } = req.body;
      article.title = title;
      article.content = striptags(content);
      article.category = category;

      // Handle image update
      if (req.file) {
        if (article.image) {
          const oldImagePath = path.join(__dirname, '../../uploads/', article.image);
          if (fs.existsSync(oldImagePath)) fs.unlinkSync(oldImagePath);
        }
        article.image = req.file.filename;
      }

      // ✅ Only admin can approve during update
      if (req.role === 'admin' && req.body.approved !== undefined) {
        article.approved = req.body.approved === 'true';
      }

      await article.save();
      res.redirect('/admin/article');

    } catch (error) {
      next(error);
    }
  }

  // DELETE Article
  async deleteArticle(req, res, next) {
    try {
      const id = req.params.id;
      const article = await newsModel.findById(id);

      if (!article) return next(createError('Article not found', 404));

      // Authors can only delete their own unapproved articles
      if (req.role === 'author' && req.id != article.author.id) {
        return next(createError('You are not authorized to delete this article', 401));
      }

      // Delete image if exists
      if (article.image) {
        const imagePath = path.join(__dirname, '../../uploads', article.image);
        if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
      }

      await article.deleteOne();
      res.json({ success: true });
      

    } catch (error) {
      next(error);
    }
  }
// GET Article Approval Page
 async articleApprovalPage(req, res, next) {
    try {
      let articles;
      if (req.role === 'admin') {
        // Admin sees all articles 
        articles = await newsModel.find({author:{$ne: req.id}})
          .populate('category', 'name')
          .populate('author', 'fullname');
      } else {
        // Author sees only their own articles
        articles = await newsModel.find({ author: req.id })
          .populate('category', 'name')
          .populate('author', 'fullname');
      }
      res.render('admin/articles/approval', { role: req.role, articles });
    } catch (error) {
      next(error);
    }
  }


  async approveArticle(req, res, next) {
    try {
        if (req.role !== 'admin') return next(createError('Unauthorized', 401));
        const id = req.params.id;

        // Ensure 'approved' field exists and set to true
        await newsModel.findByIdAndUpdate(id, { $set: { approved: true } }, { new: true, upsert: true });

        res.json({ success: true });
    } catch (error) {
        next(error);
    }
}

// POST Reject Article
async rejectArticle(req, res, next) {
    try {
        if (req.role !== 'admin') return next(createError('Unauthorized', 401));
        const id = req.params.id;

        // Ensure 'approved' field exists and set to false
        await newsModel.findByIdAndUpdate(id, { $set: { approved: false } }, { new: true, upsert: true });

        res.json({ success: true });
    } catch (error) {
        next(error);
    }
}

}

module.exports = new ArticleController();
