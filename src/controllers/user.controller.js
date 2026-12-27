import mongoose from "mongoose";
import User from "../models/users.model.js";

//controlador para obtener todos los usuarios (solo admin)
export const getUsers = async (req, res) => {
    try {
        // El rol se lee de la base de datos, no del token
        const currentUser = await User.findById(req.user.id);
        if (!currentUser) return res.status(401).json({ message: "User not found" });
        if (currentUser.role !== "admin") return res.status(403).json({ message: "Forbidden" });

        const users = await User.find().select("-password");
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error retrieving users" });
    }
};

//controlador para eliminar un usuario (el propio usuario o un admin)
export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        const currentUser = await User.findById(req.user.id);
        if (!currentUser) return res.status(401).json({ message: "User not found" });
        if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: "Invalid user id" });
        if (!currentUser._id.equals(id) && currentUser.role !== "admin") {
            return res.status(403).json({ message: "Forbidden" });
        }

        const user = await User.findByIdAndDelete(id);
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(204).json({ message: "User deleted successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error deleting user" });
    }
};
