const express = require("express");
const app = express();
const path = require("path");
const portNumber = 5000;
const bodyParser = require("body-parser");

app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
app.set("view engine", "ejs");
app.set("views", path.resolve(__dirname, "templates"));

const remove = require("./routes/remove");

// require("dotenv").config({
//    path: path.resolve(__dirname, "credentialsDontPost/.env"),
// });
const mongoose = require("mongoose");
const Team = require("./models/Teams.js");

const API = "https://valorant-api.com/v1/agents?isPlayableCharacter=true";
let agents = null; 

// used AI for API per directions
async function loadAgents() {
  if (agents) return agents;

  const res = await fetch(API);
  if (!res.ok) throw new Error("The agent API returned " + res.status);

  const json = await res.json();
  agents = json.data; 
//   console.log(agents);
  return agents;
}

function createAgentTable(agents, missingStr) {
   let agentTable = `<table border = "1"> <tr><th>Agent</th><th>Role</th><th>Description</th></tr>`;
   agents.forEach((element) => {
      agentTable += `<tr><td><img src="${element.displayIcon}" width=50 length=50><br>${element.displayName}</td><td>${element.role.displayName}</td><td>${element.description}</td></tr>`;
   });
   if (missingStr == "All Roles Covered :)") {
      agentTable += `<tr><td>Missing Roles:</td><td id=greentext>${missingStr}</td></tr></table>`;
   } else {
      agentTable += `<tr><td id=#redtext>Missing Roles:</td><td id=redtext>${missingStr}</td></tr></table>`;

   }
   return agentTable;
}

// get agent data from names
async function getAgentData(agents) {
   let apiagents = await loadAgents();
   let missingRoles = ["Controller", "Sentinel", "Duelist", "Initiator"]
   
   // get the agent data from selected and find missing roles
   let selectedArr = [];
   agents.forEach((name) => {
      apiagents.forEach((element) => {
         if (name === element.displayName) {
            selectedArr.push(element);
            // rem roles from missing if present
            missingRoles = missingRoles.filter(curr => curr != element.role.displayName);
         }
      });
   });
   
   // make the missing role string
   missingStr = "";
   if (missingRoles.length == 0) {
      missingStr = "All Roles Covered :)";
   } else {
      missingRoles.forEach(element => missingStr += `${element} `);
   }

   return [selectedArr, missingStr];
}

app.get("/addagent", async (req, res) => {
   let apiagents = await loadAgents();
   let agents = "";
   apiagents.forEach((element) => agents += `<option>${element.displayName}</option>`);
   const variables = { agents: agents };
   res.render("teambuilder", variables);
});

app.post("/displayTeam", async (request, response) => {
   try {
      // database stuff
      await mongoose.connect(process.env.MONGO_CONNECTION_STRING);
      await Team.create({
         name: request.body.name,
         agents: request.body.agentsSelected
      });
      
      let selected = request.body.agentsSelected;
      // this was breaking if i only selected one so wrap in list if only one selected
      if (typeof(selected) === "string") {
         selected = [selected];
      }
      
      let [agentData, missingStr] = await getAgentData(selected);
      let agentTable = createAgentTable(agentData, missingStr);
      const variables = { 
         name: request.body.name,
         agentTable: agentTable,
      };
      response.render("displayTeam", variables);
   } catch (err) {
      console.error(err);
   } finally {
      mongoose.disconnect();
   }
});

app.post("/selectedTeam", async (request, response) => {
   try {
      // database stuff
      await mongoose.connect(process.env.MONGO_CONNECTION_STRING);
      let selected = request.body.teamSelected;
      let returned = await Team.findOne({name: selected})
      
      let [agentData, missingStr] = await getAgentData(returned.agents);
      let agentTable = createAgentTable(agentData, missingStr);
      const variables = { 
         name: selected,
         agentTable: agentTable,
      };
      response.render("displayTeam", variables);
   } catch (err) {
      console.error(err);
   } finally {
      mongoose.disconnect();
   }
});

// select teams
app.get("/viewteams", async (request, response) => {
   try {
      await mongoose.connect(process.env.MONGO_CONNECTION_STRING);
      const teams = await Team.find({});
      let teamNames = [];
      teams.forEach((element) => teamNames += `<option>${element.name}</option>`);
      const variables = { teams: teamNames };
      response.render("viewTeams", variables);
   } catch (err) {
      console.error(err);
   } finally {
      mongoose.disconnect();
   }
});

app.use("/remove", remove);

app.get("/", async (req, res) => {
   res.render("index");
});

app.listen(portNumber);
console.log(`main URL http://localhost:${portNumber}/`);
