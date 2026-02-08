import React, { useState, useEffect } from 'react';

const API_URL = 'http://localhost:5000/api';

// Custom Modal Component
function Modal({ isOpen, onClose, onConfirm, title, message, type = 'confirm' }) {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{title}</h3>
                    <button className="modal-close" onClick={onClose}>&times;</button>
                </div>
                <div className="modal-body">
                    <p>{message}</p>
                </div>
                <div className="modal-footer">
                    {type === 'confirm' ? (
                        <>
                            <button onClick={onClose} className="modal-btn cancel-modal-btn">
                                Cancel
                            </button>
                            <button onClick={onConfirm} className="modal-btn confirm-modal-btn">
                                Confirm
                            </button>
                        </>
                    ) : (
                        <button onClick={onClose} className="modal-btn ok-modal-btn">
                            OK
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function App() {
    const [todos, setTodos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        image: null
    });
    const [editingId, setEditingId] = useState(null);
    const [imageModal, setImageModal] = useState({ isOpen: false, src: '' });
    const [currentImage, setCurrentImage] = useState(null);
    const [removeImage, setRemoveImage] = useState(false);

    // Modal state
    const [modal, setModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        type: 'confirm',
        onConfirm: null
    });

    // Show custom alert
    const showAlert = (title, message) => {
        setModal({
            isOpen: true,
            title,
            message,
            type: 'alert',
            onConfirm: null
        });
    };

    // Show custom confirm
    const showConfirm = (title, message, onConfirm) => {
        setModal({
            isOpen: true,
            title,
            message,
            type: 'confirm',
            onConfirm
        });
    };

    // Close modal
    const closeModal = () => {
        setModal({ ...modal, isOpen: false });
    };

    // Handle modal confirm
    const handleModalConfirm = () => {
        if (modal.onConfirm) {
            modal.onConfirm();
        }
        closeModal();
    };

    // Fetch all todos
    const fetchTodos = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await fetch(`${API_URL}/todos`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (Array.isArray(data)) {
                setTodos(data);
            } else {
                console.error('API returned non-array data:', data);
                setTodos([]);
            }
        } catch (error) {
            console.error('Error fetching todos:', error);
            setError('Failed to load todos. Make sure the backend is running on port 5000.');
            setTodos([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTodos();
    }, []);

    // Handle form input changes
    const handleChange = (e) => {
        const { name, value, files } = e.target;
        if (name === 'image') {
            setFormData({ ...formData, image: files[0] });
        } else {
            setFormData({ ...formData, [name]: value });
        }
    };

    // Remove image
    const handleRemoveImage = () => {
        setFormData({ ...formData, image: null });
        setCurrentImage(null);
        setRemoveImage(true);
        const fileInput = document.getElementById('imageInput');
        if (fileInput) fileInput.value = '';
    };

    // Create or Update todo
    const handleSubmit = async (e) => {
        e.preventDefault();

        const data = new FormData();
        data.append('title', formData.title);
        data.append('description', formData.description);
        if (formData.image) {
            data.append('image', formData.image);
        }
        if (removeImage) {
            data.append('removeImage', 'true');
        }

        try {
            const url = editingId ? `${API_URL}/todos/${editingId}` : `${API_URL}/todos`;
            const method = editingId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                body: data
            });

            if (!response.ok) {
                throw new Error('Failed to save todo');
            }

            setFormData({ title: '', description: '', image: null });
            setCurrentImage(null);
            setRemoveImage(false);
            setEditingId(null);
            fetchTodos();

            // Reset file input
            const fileInput = document.getElementById('imageInput');
            if (fileInput) fileInput.value = '';
        } catch (error) {
            console.error('Error saving todo:', error);
            showAlert('⚠️ Error', 'Failed to save todo. Please try again.');
        }
    };

    // Delete todo
    const handleDelete = async (id) => {
        showConfirm(
            '🗑️ Delete Todo',
            'Are you sure you want to delete this todo? This action cannot be undone.',
            async () => {
                try {
                    const response = await fetch(`${API_URL}/todos/${id}`, {
                        method: 'DELETE'
                    });

                    if (!response.ok) {
                        throw new Error('Failed to delete todo');
                    }

                    fetchTodos();
                    showAlert('✓ Deleted', 'Todo deleted successfully!');
                } catch (error) {
                    console.error('Error deleting todo:', error);
                    showAlert('⚠️ Error', 'Failed to delete todo. Please try again.');
                }
            }
        );
    };

    // Edit todo
    const handleEdit = (todo) => {
        setFormData({
            title: todo.title,
            description: todo.description || '',
            image: null
        });
        setCurrentImage(todo.image_path);
        setEditingId(todo.id);
        // Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Cancel edit
    const handleCancel = () => {
        setFormData({ title: '', description: '', image: null });
        setCurrentImage(null);
        setRemoveImage(false);
        setEditingId(null);
        const fileInput = document.getElementById('imageInput');
        if (fileInput) fileInput.value = '';
    };

    return (
        <div className="App">
            <Modal
                isOpen={modal.isOpen}
                onClose={closeModal}
                onConfirm={handleModalConfirm}
                title={modal.title}
                message={modal.message}
                type={modal.type}
            />

            {imageModal.isOpen && (
                <div className="image-modal-overlay" onClick={() => setImageModal({ isOpen: false, src: '' })}>
                    <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
                        <button className="image-modal-close" onClick={() => setImageModal({ isOpen: false, src: '' })}>
                            ✕
                        </button>
                        <img src={imageModal.src} alt="Enlarged view" />
                    </div>
                </div>
            )}

            <header>
                <h1>📝 Todo App with File Upload</h1>
            </header>

            <div className="container">
                <div className="form-section">
                    <h2>{editingId ? '✏️ Edit Todo' : '➕ Add New Todo'}</h2>
                    <form onSubmit={handleSubmit}>
                        <input
                            type="text"
                            name="title"
                            placeholder="Title"
                            value={formData.title}
                            onChange={handleChange}
                            required
                        />
                        <textarea
                            name="description"
                            placeholder="Description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="3"
                        />
                        <div className="file-input-wrapper">
                            <input
                                id="imageInput"
                                type="file"
                                name="image"
                                accept="image/*"
                                onChange={handleChange}
                            />
                            {formData.image && (
                                <span className="file-name">📎 {formData.image.name}</span>
                            )}
                            {(currentImage || formData.image) && (
                                <button type="button" onClick={handleRemoveImage} className="remove-img-btn">
                                    ✕ Remove Image
                                </button>
                            )}
                        </div>
                        <div className="button-group">
                            <button type="submit">
                                {editingId ? '✓ Update Todo' : '+ Add Todo'}
                            </button>
                            {editingId && (
                                <button type="button" onClick={handleCancel} className="cancel-btn">
                                    ✕ Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                <div className="todos-section">
                    <h2>Your Todos ({todos.length})</h2>

                    {error && (
                        <div className="error-message">
                            <p>⚠️ {error}</p>
                            <button onClick={fetchTodos} className="retry-btn">🔄 Retry</button>
                        </div>
                    )}

                    {loading ? (
                        <div className="loading">
                            <div className="spinner"></div>
                            <p>Loading todos...</p>
                        </div>
                    ) : (
                        <div className="todos-list">
                            {todos.length === 0 ? (
                                <p className="empty">No todos yet. Create one above!</p>
                            ) : (
                                todos.map(todo => (
                                    <div key={todo.id} className="todo-card">
                                        <div className="todo-image-wrapper">
                                            {todo.image_path ? (
                                                <img
                                                    src={`http://localhost:5000${todo.image_path}`}
                                                    alt={todo.title}
                                                    className="todo-image"
                                                    onClick={() => setImageModal({ isOpen: true, src: `http://localhost:5000${todo.image_path}` })}
                                                />
                                            ) : (
                                                <div className="todo-image-placeholder">
                                                    📄
                                                </div>
                                            )}
                                        </div>
                                        <div className="todo-content">
                                            <h3>{todo.title}</h3>
                                            {todo.description && <p>{todo.description}</p>}
                                            <small>📅 {new Date(todo.created_at).toLocaleString()}</small>
                                        </div>
                                        <div className="todo-actions">
                                            <button onClick={() => handleEdit(todo)} className="edit-btn">
                                                ✏️ Edit
                                            </button>
                                            <button onClick={() => handleDelete(todo.id)} className="delete-btn">
                                                🗑️ Delete
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default App;