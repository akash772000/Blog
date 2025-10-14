const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path= require('path');
const flash = require('connect-flash');
const expressLayouts = require('express-ejs-layouts');
require('dotenv').config();
const minifyHTML = require('express-minify-html-terser');

// Database Connection
const ConnectDB = require('./app/config/DbConfig');
ConnectDB();



const app = express();

// Middleware
app.use(express.urlencoded({ extended: true ,limit:'10mb'}));
app.use(express.json({limit:'10mb'}));
app.use(express.static(path.join(__dirname, 'public')));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(cookieParser());
app.use(expressLayouts);
app.set('layout','layout')
app.use(minifyHTML({
    removeComments: true,
    collapseWhitespace: true,
    minifyJS: true,
    minifyCSS: true,
    collapseBooleanAttributes: true,
    removeAttributeQuotes: true,
    removeEmptyAttributes: true,
   
}));
app.set('view engine', 'ejs');

// Routes



const adminRouter = require('./app/router/admin');
app.use('/admin',(req,res,next)=>{
    res.locals.layout='admin/layout',
    next();
})
app.use('/admin',adminRouter);

const frontendRouter = require('./app/router/frontend');
app.use('/',frontendRouter);



const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});



