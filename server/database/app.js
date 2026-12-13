const express = require('express');
const app = express();
app.use(express.json({limit:'32kb'}));
const sample = process.env.DATA_MODE === 'json';
const dealers = require('./data/dealerships.json').dealerships;
const reviews = require('./data/reviews.json').reviews;
const Dealer = require('./dealership');
const Review = require('./review');
const mongoose = require('mongoose');

function read(path, model, records, filter) {
  app.get(path, async (req,res,next) => {
    try {
      const query = filter(req.params);
      const result = sample
        ? records.filter(row => Object.keys(query).every(k => row[k] === query[k]))
        : await model.find(query, {_id:0, __v:0}).sort({id:1}).lean();
      res.json(result);
    } catch (e) { next(e); }
  });
}
read('/fetchReviews', Review, reviews, () => ({}));
read('/fetchReviews/dealer/:id', Review, reviews, p => ({dealership:Number(p.id)}));
read('/fetchDealers', Dealer, dealers, () => ({}));
read('/fetchDealers/:state', Dealer, dealers, p => ({state:p.state}));
read('/fetchDealer/:id', Dealer, dealers, p => ({id:Number(p.id)}));
app.get('/', (req,res) => res.send('Dealership API'));
app.post('/insert_review', async (req,res,next) => {
  try {
    const last = sample ? reviews[reviews.length-1] : await Review.findOne().sort({id:-1});
    const item = new Review({...req.body, id:(last?.id || 0)+1});
    await item.validate();
    if (sample) reviews.push(item.toObject());
    else await item.save();
    res.status(201).json(item);
  } catch (e) { next(e); }
});
async function start() {
  if (!sample) {
    await mongoose.connect(process.env.MONGO_URL || 'mongodb://mongo_db:27017/dealershipsDB');
    if (!await Dealer.exists({})) await Dealer.insertMany(dealers);
    if (!await Review.exists({})) await Review.insertMany(reviews);
  }
  app.listen(3030, () => console.log('Dealership API ready on 3030'));
}
start().catch(e => {console.error(e.message); process.exitCode = 1;});
