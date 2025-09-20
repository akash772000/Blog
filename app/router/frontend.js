const express = require('express');
const siteController = require('../controller/siteController');
const router = express.Router();

const loadCommonData = require('../middleware/loadCommonData');
router.use(loadCommonData)

router.get('/',siteController.index )
router.get('/category/:name',siteController.articleByCategories )
router.get('/single_article/:id', siteController.singleArticle)

router.get('/search',siteController.serach )
router.get('/author/:id',siteController.author)
router.post('/single_article/:id',siteController.addcomment)


router.use((req, res, next) => { 
  res.status(404).render('404',{
    message: 'Page not found'
  })
});

// 500 Error Handler
router.use((err, req, res, next) => { 
  console.error(err.stack);
  const status = err.status || 500;
  
  res.status(status).render('errors',{
    message: err.message || 'Something went wrong',
    status
  })
});



module.exports = router;