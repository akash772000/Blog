const userModel = require('../models/User');
const Article = require('../models/News');
const newsModel = require('../models/News');
const Category = require('../models/Category');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const Setting = require('../models/setting');
const fs = require('fs');
const path = require('path');
dotenv.config();
const createError = require('../helper/error-message');

class userController {

    async loginpage(req, res) {
        res.render('admin/login', {
            layout: false,
            errors: []
        });
    }
    async adminLogin(req, res, next) {
        const errors = validationResult(req);
        // console.log("Validation Errors:", errors.array()); 
        if (!errors.isEmpty()) {
            return res.render('admin/login', {
                layout: false,
                errors: errors.array()   // 👈 send error array
            });
        }


        const { username, password } = req.body;
        try {
            const user = await userModel.findOne({ username });
            if (!user) {
                return next(createError('Invalid Credentials', 401));
            }

            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return next(createError('Invalid Credentials', 401));
            }
            const payload = {
                id: user._id,
                username: user.username,
                role: user.role,
                fullname: user.fullname


            };

            const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
            res.cookie('jwt', token, { httpOnly: true, maxAge: 60 * 60 * 1000 }); // 1 hour
            res.redirect('/admin/dashboard');
        } catch (error) {
            next(error);
        }

    }
    async logout(req, res) {
        res.clearCookie('jwt');
        res.redirect('/admin/');
    }

    async dashboard(req, res, next) {
        try {
            let articleCount;
            const userCount = await userModel.countDocuments();
            if (req.role === 'author') {
                articleCount = await Article.countDocuments({ author: req.id });
            }
            else {
                articleCount = await Article.countDocuments();
            }



            const categoryCount = await Category.countDocuments();

            res.render('admin/dashboard', {
                role: req.role,
                fullname: req.fullname,
                userCount,
                articleCount,
                categoryCount
            });
        } catch (error) {
            next(error);
        }
    }




    async settings(req, res, next) {
        try {
            const settings = await Setting.findOne();
            res.render('admin/settings', { role: req.role, settings });
        } catch (error) {
            next(error);
        }
    }
    async saveSettings(req, res, next) {
        const { website_title, footer_description } = req.body;
        const website_logo = req.file?.filename;

        try {
            let setting = await Setting.findOne();
            if (!setting) {
                setting = new Setting();
            }
            setting.website_title = website_title;
            setting.footer_description = footer_description;

            if (website_logo) {
                if (setting.website_logo) {
                    const logoPath = path.join(__dirname, '../../uploads', setting.website_logo);

                    if (fs.existsSync(logoPath)) {
                        fs.unlinkSync(logoPath);
                    }
                }
                setting.website_logo = website_logo;
            }

            await setting.save();
            res.redirect('/admin/settings');
        } catch (error) {
            next(error)
        }

    }


    async allUsers(req, res) {
        const users = await userModel.find();
        res.render('admin/users', { users, role: req.role });
    }
    async addUserPage(req, res) {
        res.render('admin/users/create', { role: req.role, errors: 0 });
    }
    async addUser(req, res) {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            // return res.status(400).json({
            //     errors: errors.array()
            // });
            return res.render('admin/users/create', {
                role: req.role,
                errors: errors.array()
            });
        }
        await userModel.create(req.body);
        res.redirect('/admin/users');
    }
    async updateUserPage(req, res) {
        try {
            const user = await userModel.findById(req.params.id);
            if (!user) return next(createError('User not found', 404));
            res.render('admin/users/update', { user, role: req.role, errors: 0 });
        } catch (error) {
            console.log(error);
            res.redirect('/admin/users');
        }

    }
    async updateUser(req, res) {
        const { fullname, password, role } = req.body;
        try {
            const user = await userModel.findById(req.params.id);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {

                return res.render('admin/users/update', {
                    user: req.body,
                    role: req.role,
                    errors: errors.array()
                });
            }


            if (!user) return next(createError('User not found', 404));
            user.fullname = fullname || user.fullname;
            if (password) user.password = password;
            user.role = role || user.role;
            await user.save();
            res.redirect('/admin/users');
        } catch (error) {
            console.log(error);
            res.redirect('/admin/users');
        }
    }
    async deleteUser(req, res, next) {
        const id = req.params.id
        try {
            const user = await userModel.findById(id)
            if (!user) {
                return next(createError('User not found', 404));
            }

            const article = await newsModel.findOne({ author: id });
            if (article) {
                return res.status(400).json({ success: false, message: 'User is associated with an article' });
            }

            await user.deleteOne()
            res.json({ success: true })
        } catch (error) {
            next(error)
        }

    }





}
module.exports = new userController();