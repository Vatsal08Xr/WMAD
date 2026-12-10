var supabaseUrl = "https://pchhltlxpjcyrefualdq.supabase.co";
var supabaseKey = "sb_publishable_KruzYKN4n5_0C6FUS8y1MQ_LShXeFv5";
var db = Supabase.createClient(supabaseUrl, supabaseKey);

var currentUser = "";
var messages = [];
var files = [];
var tasks = [];

function setName() {
  var input = document.getElementById("nameInput");
  var name = input.value.trim();
  if (name === "") {
    return;
  }
  currentUser = name;
  document.getElementById("userStatus").textContent = "Chatting as: " + currentUser;
  document.getElementById("sendBtn").disabled = false;
  input.value = "";
}

function showMessages() {
  var chatBox = document.getElementById("chatBox");
  var html = "";
  for (var i = 0; i < messages.length; i++) {
    html += '<div class="msg">' +
      '<div class="msg-sender">' + messages[i].sender + ':</div>' +
      '<div>' + messages[i].text + '</div>' +
      '</div>';
  }
  chatBox.innerHTML = html;
  chatBox.scrollTop = chatBox.scrollHeight;
}

var chatChannel = db.channel("team-chat");
chatChannel
  .on("broadcast", { event: "message" }, function(res) {
    messages.push(res.payload);
    showMessages();
  })
  .subscribe();

function sendMessage() {
  if (currentUser === "") {
    return;
  }
  var input = document.getElementById("msgInput");
  var text = input.value.trim();
  if (text === "") {
    return;
  }
  var msg = { sender: currentUser, text: text };
  messages.push(msg);
  showMessages();
  chatChannel.send({
    type: "broadcast",
    event: "message",
    payload: msg
  });
  input.value = "";
}

function showFiles() {
  var fileList = document.getElementById("fileList");
  var html = "";
  for (var i = 0; i < files.length; i++) {
    html += '<div class="item">' + files[i].name + '</div>';
  }
  fileList.innerHTML = html;
}

function loadFiles() {
  db.from("shared_files").select("*").then(function(res) {
    if (res.data) {
      files = res.data;
      showFiles();
    }
  });
}

function addFile() {
  var input = document.getElementById("fileInput");
  if (input.files.length === 0) {
    return;
  }
  var file = input.files[0];
  db.storage.from("files").upload(file.name, file).then(function() {
    db.from("shared_files").insert({ name: file.name }).then(function() {
      input.value = "";
    });
  });
}

db.channel("files-changes")
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "shared_files" }, function(payload) {
    files.push(payload.new);
    showFiles();
  })
  .subscribe();

function showTasks() {
  var taskList = document.getElementById("taskList");
  var html = "";
  for (var i = 0; i < tasks.length; i++) {
    var checked = tasks[i].done ? "checked" : "";
    var doneClass = tasks[i].done ? "done" : "";
    html += '<div class="item ' + doneClass + '">' +
      '<input type="checkbox" ' + checked + ' onchange="toggleTask(' + tasks[i].id + ', ' + tasks[i].done + ')"> ' +
      tasks[i].text +
      '</div>';
  }
  taskList.innerHTML = html;
}

function loadTasks() {
  db.from("tasks").select("*").order("id").then(function(res) {
    if (res.data) {
      tasks = res.data;
      showTasks();
    }
  });
}

function addTask() {
  var input = document.getElementById("taskInput");
  var taskText = input.value.trim();
  if (taskText === "") {
    return;
  }
  db.from("tasks").insert({ text: taskText, done: false }).then(function() {
    input.value = "";
  });
}

function toggleTask(id, currentDone) {
  db.from("tasks").update({ done: !currentDone }).eq("id", id).then(function() {});
}

db.channel("tasks-changes")
  .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, function() {
    loadTasks();
  })
  .subscribe();

document.getElementById("setNameBtn").addEventListener("click", setName);
document.getElementById("sendBtn").addEventListener("click", sendMessage);
document.getElementById("addFileBtn").addEventListener("click", addFile);
document.getElementById("addTaskBtn").addEventListener("click", addTask);

loadFiles();
loadTasks();
