const userModel = require('../models/User');
const categoryModel = require('../models/Category');
const newsModel = require('../models/News');
const fs = require('fs');
const path = require('path');
const createError = require('../helper/error-message');
const { validationResult } = require('express-validator');
const striptags = require('striptags');


class airticleController {

    async allArticle(req, res,next) {
        try {
            let articles;
            if (req.role === 'admin') {
                articles = await newsModel.find()
                    .populate('category', 'name')
                    .populate('author', 'fullname');
            } else {
                articles = await newsModel.find({ author: req.id })
                    .populate('category', 'name')
                    .populate('author', 'fullname');
            }
            res.render('admin/articles', { role: req.role, articles });
        } catch (error) {
            next(error);

        }
    }
    async addArticlePage(req, res) {
        const categories = await categoryModel.find();
        res.render('admin/articles/create', { role: req.role, categories,errors:0 });
    }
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

    // ✅ remove all HTML tags
    const plainContent = striptags(content);

    const article = new newsModel({
      title,
      content: plainContent, // save only clean text
      category,
      author: req.id,
      image: req.file ? req.file.filename : null
    });

    await article.save();
    res.redirect('/admin/article');
  } catch (error) {
    console.log(error);
    res.redirect('/admin/add-article');
  }
}
    async updateArticlePage(req, res,next) {
        const id = req.params.id
        


        try {
            
            const article = await newsModel.findById(id).populate('author', 'fullname').populate('category', 'name');
            if (!article) 
            {
                // const err = new Error('Article not found');
                // err.status = 404;
                // return next(err);
                return next(createError('Article not found',404));
            }
            if (req.role === 'author') {
                if (req.id != article.author.id) {
                     return next(createError('You are not authorized to Delete this article',401));
                    
                }

            }
            const categories = await categoryModel.find();
            res.render('admin/articles/update', { role: req.role, article, categories ,errors:0});
        } catch (error) {
            next(error);
        }

    }
    async updateArticle(req, res,next) {
         const id = req.params.id;
         const errors = validationResult(req);
            const categories = await categoryModel.find();
        if (!errors.isEmpty()) {

            return res.render('admin/articles/update', {
                article:req.body,
                categories,
                role: req.role,
                errors: errors.array()
            });
        }

        try {
           
            const article = await newsModel.findById(id);
            if (!article) 
            {
                 return next(createError('Article not found',404));
            };
            if (req.role === 'author') {
                if (req.id != article.author.id) {
                     return next(createError('You are not authorized to Delete this article',401));
                }

            }

            const { title, content, category } = req.body;
            article.title = title;
            article.content = content;
            article.category = category;

            if (req.file) {
                // Delete old image if exists
                if (article.image) {
                    const oldImagePath = path.join(__dirname, '../../uploads/', article.image);
                    fs.unlinkSync(oldImagePath);

                }
                article.image = req.file.filename;
            }

            await article.save();
            res.redirect('/admin/article');
        } catch (error) {
            next(error);
        }
    }
    async deleteArticle(req, res,next) {
        try {
            const id = req.params.id;
            const article = await newsModel.findByIdAndDelete(id);
             if (!article) 
            {
              return next(createError('Article not found',404));
            }
            if (req.role === 'author') {
                if (req.id != article.author.id) {
                    // return res.status(403).send('You are not authorized to Delete this article');
                    return next(createError('You are not authorized to Delete this article',401));
                }

            }
            try {
                const imagePath = path.join(__dirname, '../../uploads', article.image);
                fs.unlinkSync(imagePath);
            } catch (error) {
                console.error('Error deleting image:', error);
            }

            await article.deleteOne();
            // res.redirect('/admin/article');
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    }

}
module.exports = new airticleController();