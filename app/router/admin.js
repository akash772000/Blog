const express = require('express');
const userController = require('../controller/userController');
const categoryController = require('../controller/categoryController');
const articleController = require('../controller/airticleController');
const commentController = require('../controller/commentController');
const isLoggedIn = require('../middleware/isLoggedin');
const isAdmin = require('../middleware/isAdmin');
const upload = require('../middleware/multer');

// ✅ Centralized validations
const {
  loginValidation,
  userValidation,
  userUpdateValidation,
  categoryValidation,
  articleValidation
} = require('../middleware/validation');

const router = express.Router();

// =======================
// Auth Routes
// =======================
router.get('/', userController.loginpage);
router.post('/index', loginValidation, userController.adminLogin);
router.get('/logout', userController.logout);

// =======================
// Dashboard & Settings
// =======================
router.get('/dashboard', isLoggedIn, userController.dashboard);
router.get('/settings', isLoggedIn, isAdmin, userController.settings);
router.post(
  '/save-settings',
  isLoggedIn,
  isAdmin,
  upload.single('website_logo'),
  userController.saveSettings
);

// =======================
// User CRUD
// =======================
router.get('/users', isLoggedIn, isAdmin, userController.allUsers);
router.get('/add-user', isLoggedIn, isAdmin, userController.addUserPage);
router.post('/add-user', isLoggedIn, userValidation, userController.addUser);
router.get('/update-user/:id', isLoggedIn, isAdmin, userController.updateUserPage);
router.post(
  '/update-user/:id',
  isLoggedIn,
  isAdmin,
  userUpdateValidation,
  userController.updateUser
);
router.delete('/delete-user/:id', isLoggedIn, isAdmin, userController.deleteUser);


// =======================
// Category CRUD
// =======================
router.get('/category', isLoggedIn, isAdmin, categoryController.allCategory);
router.get('/add-category', isLoggedIn, isAdmin, categoryController.addCategoryPage);
router.post(
  '/add-category',
  isLoggedIn,
  isAdmin,
  categoryValidation,
  categoryController.addCategory
);
router.get('/update-category/:id', isLoggedIn, isAdmin, categoryController.updateCategoryPage);
router.post(
  '/update-category/:id',
  isLoggedIn,
  isAdmin,
  categoryValidation,
  categoryController.updateCategory
);

// router.post('/update-category/:id', isLoggedIn, isAdmin,  isValid.categoryValidation, categoryController.updateCategory);
router.delete('/delete-category/:id', isLoggedIn, isAdmin, categoryController.deleteCategory);

// =======================
// Article CRUD
// =======================
router.get('/article', isLoggedIn, articleController.allArticle);
router.get('/add-article', isLoggedIn, articleController.addArticlePage);
router.post(
  '/add-article',
  isLoggedIn,
  upload.single('image'),
  articleValidation,
  articleController.addArticle
);
router.get('/update-article/:id', isLoggedIn, articleController.updateArticlePage);
router.post(
  '/update-article/:id',
  isLoggedIn,
  upload.single('image'),
  articleValidation,
  articleController.updateArticle
);
router.delete('/delete-article/:id', isLoggedIn, articleController.deleteArticle);


router.get('/article-approval',isLoggedIn,articleController.articleApprovalPage);



router.post('/article-approve/:id', isLoggedIn, isAdmin, articleController.approveArticle);
router.post('/article-reject/:id', isLoggedIn, isAdmin, articleController.rejectArticle);



// =======================
// Comments
// =======================
//Comment Routes
router.get('/comments', isLoggedIn, commentController.allComments);
router.put('/update-comment-status/:id', isLoggedIn, commentController.updateCommentStatus);
router.delete('/delete-comment/:id', isLoggedIn, commentController.deleteComment);

// =======================
// 404 Middleware
// =======================
router.use((req, res) => {
  res.status(404).render('./admin/404', {
    message: 'Page not found',
    role: req.role || null
  });
});

// =======================
// 500 Error Handler
// =======================
router.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.status || 500;
  let view;
  switch (status) {
    case 401: view = './admin/401'; break;
    case 404: view = './admin/404'; break;
    case 500: view = './admin/500'; break;
    default: view = './admin/500';
  }
  res.status(status).render(view, {
    message: err.message || 'Something went wrong',
    role: req.role || null
  });
});

module.exports = router;
