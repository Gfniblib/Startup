# Lorebound RPG

[My Notes](notes.md)

### Short Description of the Project

This web rpg is an asynchronous JRPG web-browser game. Players will create an account so their characters can be saved and then they will be matched with other players' characters for battles. When characters die in battle the player will be prompted to create a new one and the dead character's score will be added to the scoreboard.

### Elevator pitch

Designed to run in a background tab of your PC or directly in your phone's browser, this web RPG has you form asynchronous parties with other real players. Delve into the world of Lorebound (Subject to change) to become one of the legends. During work breaks, collect loot in battle to help you climb the leaderboard, but beware because once you die, there is no coming back.

### Design

![Mobile mockup](images/CS260Mockup1.png)
![PC mockup](images/CS260Mockup2.png)

Sequence diagram showing how the player will receive info of other players characters to use in asynchronous battles.

```mermaid
sequenceDiagram
    actor LocalPlayer
    actor OtherPlayer
    actor Server
    LocalPlayer->>Server: Upload Character Information
    Server-->>LocalPlayer: Ally Character Information
    OtherPlayer->>Server: Upload Ally Character Information
    Server-->>OtherPlayer: Message ally player that their character helped out someone.
```

### Key features

- High score leaderboard will be stored persistently
- Database will store player data with a reference to an account
- Ability to create and login to an account
- Players will pull data about other characters for the battles
- Feature a randomized set of battles for characters to take on
- https://api.openweathermap.org I will work out a way to make use of the apis available by openweather. Maybe the weather will have slight effects on the battle.

### Technologies

I am going to use the required technologies in the following ways.

- **HTML** - Two different pages, one for the login and one for the game page. The game page would mainly just be a container to run the actual program. 
- **CSS** - The css will have appropriate margins and color choices that will make the text easy to read. 
- **React** - React will handle the login as well as the routing feature to switch between login and game views. React can check to see if the user is on mobile or PC and then render a different layout accordingly.
- **Service** - Backend will deal with the following:
    - Fetching login info and character info
    - Uploading final character score on death to the leaderboard
    - Retrieve information for upcoming battles.
    - Updating the characters info to have one source of truth
- **DB/Login** - Database will store the login information as well as character information, gear info, etc. 
- **WebSocket** - Websocket will allow the players to gain small bonuses when their character is used to help other players. They will receive real time messages when their character helped out someone else.

## 🚀 Specification Deliverable

> [!NOTE]
> Fill in this sections as the submission artifact for this deliverable. You can refer to this [example](https://github.com/webprogramming260/startup-example/blob/main/README.md) for inspiration.

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Git commit requirement)
- [X] Proper use of Markdown
- [x] A concise and compelling elevator pitch
- [X] Description of key features
- [X] Description of how you will use each technology including your 3rd party API and use of WebSocket
- [x] One or more rough sketches of your application. Images must be embedded in this file using Markdown image references.

## 🚀 AWS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] **Rented EC2 server** - I rented an EC2 server from Amazon Web Services
- [x] **Leased domain name** - I successfully leased "andrewhokanson.link" from NameCheap
- [x] **Server accessible** from my domain: [https://andrewhokanson.link](https://andrewhokanson.link) - I successfully hooked everything up and had a working page.

## 🚀 HTML deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **HTML pages** - I have two pages besides the original index.html. Each of them are as I planned out in my mockup.
- [x] **Proper HTML element usage** - I branched out and used a variety of html elements and did my best to have structure despite not much css.
- [x] **Links** - I added a link to my github repository that is quite visible on the html blank white background. The pages are also linked together and easily navigatable from the navbar.
- [x] **Text** - I believe all of my text whether button, list, or whatever else to be explanatory and helpful to the player. Some are just there to point out the placeholders for scannability. I also added text for when an image fails to load for all my users in africa (professor's words not mine).
- [x] **3rd party API placeholder** - I added an informational list to explain to the player how the current weather will effect gameplay. It is a placeholder for when the values will be automatically pulled from openweather
- [x] **Images** - I added one image to be part of the placeholder for the main application as I haven't written it yet. I also added a silly little image as a kind of logo for the game.
- [x] **Login placeholder** - I added a little placeholder login/create account element in the login/root page. 
- [x] **DB data placeholder** - I created a high score page with a table placeholder which will eventually use the database to get the information.
- [x] **WebSocket placeholder** - I created a placeholder button which shows the alert system I would like to use to notify the player if their character helps out someone else in battle. 

## 🚀 CSS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Visually appealing colors and layout. No overflowing elements.** - Unless I'm colorblind I think the sites colors are okay. The elements are hands off and separated by a wall.
- [x] **Use of a CSS framework** - I made use of bootstrap where I could!
- [x] **All visual elements styled using CSS** - Every visible element has some CSS or a bootstrap automated style.
- [x] **Responsive to window resizing using flexbox and/or grid display** - Made use of flexbox to plan out the different layouts on pc and mobile. Even for the really thin screens.
- [x] **Use of a imported font** - I imported a silly pixel fantasy font for the title.
- [x] **Use of different types of selectors including element, class, ID, and pseudo selectors** - I tried out the pseudo and ID tags to make some things work, but mainly used element and class tags.

## 🚀 React part 1: Routing deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Bundled using Vite** - I bundled it up using Vite.
- [x] **Components** - I have multiple react components that are displayed using the router.
- [x] **Router** - I have routing between react components working.

## 🚀 React part 2: Reactivity deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **All functionality implemented or mocked out** - I think most of the final functionality that I will want is in place. Especially the mockups for socket, database, etc.
- [x] **Hooks** - There are plenty of react hooks implemented into the code currently.

## 🚀 Service deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Node.js/Express HTTP service** - I followed the example of simon service to implement node and express
- [x] **Static middleware for frontend** - I made use of static middleware
- [x] **Calls to third party endpoints** - I specifically made use of openweather's api
- [x] **Backend service endpoints** - I followed the example of simon service which I hope is okay. The professor even said we would have something very similar so I literally did use the same stuff.
- [x] **Frontend calls service endpoints** - The frontend makes use of the backend endpoints to hide sensitive info.
- [x] **Supports registration, login, logout, and restricted endpoint** - I hid the scores page and have login logout and registration working.
- [x] **Uses BCrypt to hash passwords** - I use bcrypt to hash the passwords.

## 🚀 DB deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I did 10 github commits, as well as uploading the simon DB.
- [x] **Stores data in MongoDB** - I used mongo DB to store a list of alive and a separate collection for dead ones.
- [x] **Stores credentials in MongoDB** - I followed simon db's example and stored my user's info in mongoDB.

## 🚀 WebSocket deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Backend listens for WebSocket connection** - Also working based off of the simon websocket project.
- [x] **Frontend makes WebSocket connection** - Based off of the websocket simon project and it's working.
- [x] **Data sent over WebSocket connection** - Yes it is working I checked using the active player count.-
- [x] **WebSocket data displayed** - In the bottom right there is an active player count.
- [x] **Application is fully functional** - I think I have a working version of what I wanted. There is a lot more I want to do with it with graphics, UI, and more content and all that, but I feel that I was able to use the systems that we learned in this class to make what I wanted to have.
