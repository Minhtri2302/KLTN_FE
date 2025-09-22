import { useState } from "react";

function App() {
  const [task, setTask] = useState("");          // lưu nội dung đang nhập
  const [todos, setTodos] = useState([]);        // danh sách công việc

  // Thêm công việc
  const addTask = () => {
    if (task.trim() === "") return;  // không cho thêm rỗng
    setTodos([...todos, task]);      // thêm vào danh sách
    setTask("");                     // reset ô nhập
  };

  // Xóa công việc
  const deleteTask = (index) => {
    const newTodos = todos.filter((_, i) => i !== index);
    setTodos(newTodos);
  };

  return (
    <div style={{ padding: 20, maxWidth: 400, margin: "auto" }}>
      <h2>✅ Todo List</h2>

      {/* Ô nhập */}
      <input
        type="text"
        placeholder="Nhập công việc..."
        value={task}
        onChange={(e) => setTask(e.target.value)}
      />
      <button onClick={addTask}>Thêm</button>

      {/* Danh sách công việc */}
      <ul>
        {todos.map((t, index) => (
          <li key={index}>
            {t}{" "}
            <button onClick={() => deleteTask(index)}>❌ Xóa</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
