const categoryModel = require('../models/Category');
const { validationResult } = require('express-validator');
const createError = require('../helper/error-message');
const newsModel = require('../models/News');
class categoryController {
    async allCategory(req, res) {
        const categories = await categoryModel.find();
        res.render('admin/categories/index', { role: req.role, categories });
    }
    async addCategoryPage(req, res) {
        res.render('admin/categories/create', { role: req.role, errors: [] });
    }
    async addCategory(req, res, next) {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {

            return res.render('admin/categories/create', {
                role: req.role,
                errors: errors.array()
            });
        }

        try {

            await categoryModel.create(req.body);
            res.redirect('/admin/category');
        } catch (error) {
            next(error);
        }
    }

    async updateCategoryPage(req, res) {

        try {
            const category = await categoryModel.findById(req.params.id);
            if (!category) return next(createError('Category not found', 404));
            res.render('admin/categories/update', { role: req.role, category, errors: [] });
        } catch (error) {
            console.log(error);
            res.redirect('/admin/category');
        }

    }
    async updateCategory(req, res, next) {
        const id = req.params.id;

  const errors = validationResult(req); 
//   console.log(errors);
  
     if (!errors.isEmpty()) {
      const category = await categoryModel.findById(id)
      return res.render('admin/categories/update',{
        category,
        role: req.role,
        errors: errors.array()
      })
    }
  try {
    const category = await categoryModel.findById(id);
    if (!category) {
      return next(createError('Category not found', 404));
    }

    category.name = req.body.name;
    category.description = req.body.description;

    await category.save();
    res.redirect('/admin/category');
  } catch (error) {
    // res.status(400).send(error);
    next(error)
  }
    }
    async deleteCategory(req, res, next) {
        const id = req.params.id;
        try {
            const category = await categoryModel.findById(id);
            if (!category) {
                return next(createError('Category not found', 404));
            }

            const article = await newsModel.findOne({ category: id });
            if (article) {
                return res.status(400).json({ success: false, message: 'Category is associated with an article' });
            }

            await category.deleteOne();
            res.json({ success: true });
        } catch (error) {
            // res.status(400).send(error);
            next(error)
        }
    }

}
module.exports = new categoryController();