
import bcrypt from 'bcrypt';

import {
    createUser,
    authenticateUser,
    getAllUsers
} from '../models/users.js';

import {
    addVolunteer,
    removeVolunteer,
    getProjectsByVolunteer
} from '../models/volunteers.js';

// Display the registration form
const showUserRegistrationForm = (req, res) => {
    res.render('register', { title: 'Register' });
};

// Process user registration
const processUserRegistrationForm = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        await createUser(name, email, passwordHash);

        req.flash('success', 'Registration successful! Please log in.');
        return res.redirect('/login');

    } catch (error) {
        console.error('Error registering user:', error);
        req.flash('error', 'An error occurred during registration. Please try again.');
        return res.redirect('/register');
    }
};

// Display the login form
const showLoginForm = (req, res) => {
    res.render('login', { title: 'Login' });
};

// Process user login
const processLoginForm = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await authenticateUser(email, password);

        if (!user) {
            req.flash('error', 'Invalid email or password.');
            return res.redirect('/login');
        }

        req.session.regenerate((error) => {
            if (error) {
                console.error('Error regenerating session:', error);
                return res.redirect('/login');
            }

            req.session.user = user;

            req.flash('success', 'Login successful!');

            if (res.locals.NODE_ENV === 'development') {
                console.log('User logged in successfully:', user.user_id);
            }

            req.session.save((saveError) => {
                if (saveError) {
                    console.error('Error saving session:', saveError);
                    return res.redirect('/login');
                }

                return res.redirect('/dashboard');
            });
        });

    } catch (error) {
        console.error('Error during login:', error);
        req.flash('error', 'An error occurred during login. Please try again.');
        return res.redirect('/login');
    }
};

// Process user logout
const processLogout = (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            console.error('Error destroying session:', error);
            return res.redirect('/dashboard');
        }

        return res.redirect('/login');
    });
};

// Middleware to protect routes that require login
const requireLogin = (req, res, next) => {
    if (!req.session || !req.session.user) {
        req.flash('error', 'You must be logged in to access that page.');
        return res.redirect('/login');
    }

    next();
};

/**
 * Middleware factory to require a specific role.
 */
const requireRole = (role) => {
    return (req, res, next) => {
        if (!req.session || !req.session.user) {
            req.flash('error', 'You must be logged in to access this page.');
            return res.redirect('/login');
        }

        if (req.session.user.role_name !== role) {
            req.flash('error', 'You do not have permission to access this page.');
            return res.redirect('/dashboard');
        }

        next();
    };
};

// Display the user's dashboard
const showDashboard = async (req, res, next) => {
    try {
        const user = req.session.user;

        const projects = await getProjectsByVolunteer(user.user_id);

        res.render('dashboard', {
            title: 'Dashboard',
            name: user.name,
            email: user.email,
            projects
        });

    } catch (error) {
        console.error('Error displaying dashboard:', error);
        next(error);
    }
};

/**
 * Register a logged-in user as a project volunteer.
 */
const processVolunteerRegistration = async (req, res, next) => {
    try {
        const userId = req.session.user.user_id;
        const projectId = req.params.projectId;

        const result = await addVolunteer(userId, projectId);

        if (result) {
            req.flash('success', 'You are now volunteering for this project!');
        } else {
            req.flash('info', 'You are already volunteering for this project.');
        }

        return res.redirect(`/project/${projectId}`);

    } catch (error) {
        console.error('Error registering volunteer:', error);
        next(error);
    }
};

/**
 * Remove a user from a project's volunteer list.
 */
const processVolunteerRemoval = async (req, res, next) => {
    try {
        const userId = req.session.user.user_id;
        const projectId = req.params.projectId;

        const result = await removeVolunteer(userId, projectId);

        if (result) {
            req.flash('success', 'You have successfully removed yourself as a volunteer.');
        } else {
            req.flash('info', 'You were not registered for this project.');
        }

        if (req.body.returnTo === 'dashboard') {
            return res.redirect('/dashboard');
        }

        return res.redirect(`/project/${projectId}`);

    } catch (error) {
        console.error('Error removing volunteer:', error);
        next(error);
    }
};

/**
 * Display all registered users.
 */
const showUsers = async (req, res, next) => {
    try {
        const users = await getAllUsers();

        res.render('users', {
            title: 'Registered Users',
            users
        });

    } catch (error) {
        console.error('Error displaying registered users:', error);
        next(error);
    }
};

// Export controller functions
export {
    showUserRegistrationForm,
    processUserRegistrationForm,
    showLoginForm,
    processLoginForm,
    processLogout,
    requireLogin,
    requireRole,
    showDashboard,
    showUsers,
    processVolunteerRegistration,
    processVolunteerRemoval
};
