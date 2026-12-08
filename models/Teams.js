const mongoose = require("mongoose");

const TeamsSchema = new mongoose.Schema({
   name: {
      type: String,
      required: true,
      unique: true,
   },
   agents: {
      type: [String],
      required: true
   }
});

const Team = mongoose.model("Team", TeamsSchema);
module.exports = Team;
