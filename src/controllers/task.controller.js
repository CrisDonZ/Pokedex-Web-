import Task from "../models/task.model.js"


export const getTasks = async(req, res) => {
    const tasks = await Task.find({
        user: req.user.id 
    }).populate("user", "username email")// Nunca el usuario completo: incluye el hash de la contraseña
    res.json(tasks)
}

export const createTask = async(req, res) => {
    const { title, description, date} = req.body 

    console.log(req.user)

    const newTask = new Task({ 
        title, 
        description, 
        date,
        user: req.user.id// Assuming you have userId in the request object from auth middleware
    })
    const savedTask = await newTask.save()
    res.status(201).json(savedTask)
}

// Una tarea ajena responde 404, igual que si no existiera
export const getTaskById = async (req, res) => {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id })
    if(!task) return res.status(404).json({message: "Task not found"})
    res.json(task)
}

export const deleteTask = async (req, res) => {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id })
    if(!task) return res.status(404).json({message: "Task not found"})
    res.status(204).json({message: "Task deleted successfully"})
}

export const updateTask = async (req, res) => {
    // Solo los campos editables: así no llegan a Mongo operadores ni campos ajenos al modelo
    const changes = {}
    for (const field of ["title", "description", "date"]) {
        if (req.body[field] !== undefined) changes[field] = req.body[field]
    }
    if (Object.keys(changes).length === 0) return res.status(400).json({message: "title, description or date is required"})

    const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, changes, 
    {
        new: true,
        runValidators: true,
    })
    if(!task) return res.status(404).json({message: "Task not found"})
    res.json(task)
}

