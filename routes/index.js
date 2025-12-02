var express = require('express');
var path = require('path');
var router = express.Router();

router.get('/', function(req, res) {
  res.redirect('/login');
});

router.get('/login', function(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

router.get('/register', function(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'register.html'));
});

module.exports = router;
