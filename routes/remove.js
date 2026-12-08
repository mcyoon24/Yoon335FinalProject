const express = require('express');
const router = express.Router();
const mongoose = require("mongoose");
const Team = require("../models/Teams.js");

/* router is like a mini application
   endpoint that processes anything that
   starts with /building
*/

/* We can add our own middleware that only
   applies to buildings */


// http://localhost:3000/buildings/
 
router.get("/", (request, response) => {
    response.render("remove");
});

// remove submit
router.post("/", async (request, response) => {
   try {
      await mongoose.connect(process.env.MONGO_CONNECTION_STRING);
      /* Deleting all songs */
      await Team.deleteMany({});
      mongoose.disconnect();
      response.render("index")
   } catch (err) {
      console.error(err);
   }
});
module.exports = router;