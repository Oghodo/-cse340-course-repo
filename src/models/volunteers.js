
import db from './db.js';

/**
 * Add a user as a volunteer for a project.
 */
const addVolunteer = async (userId, projectId) => {
    try {
        const query = `
            INSERT INTO project_volunteers (
                user_id,
                project_id
            )
            VALUES ($1, $2)
            ON CONFLICT (user_id, project_id) DO NOTHING
            RETURNING volunteer_id;
        `;

        const result = await db.query(query, [userId, projectId]);

        return result.rows[0] || null;
    } catch (error) {
        console.error('Error adding volunteer:', error);
        throw error;
    }
};

/**
 * Remove a user from a project's volunteer list.
 */
const removeVolunteer = async (userId, projectId) => {
    try {
        const query = `
            DELETE FROM project_volunteers
            WHERE user_id = $1
            AND project_id = $2
            RETURNING volunteer_id;
        `;

        const result = await db.query(query, [userId, projectId]);

        return result.rows[0] || null;
    } catch (error) {
        console.error('Error removing volunteer:', error);
        throw error;
    }
};

/**
 * Get all projects a specific user has volunteered for.
 */
const getProjectsByVolunteer = async (userId) => {
    try {
        const query = `
            SELECT
                p.project_id,
                p.name,
                p.name AS title,
                p.description,
                p.location,
                p.project_date,
                p.project_date AS date,
                o.name AS organization_name,
                pv.signup_date
            FROM project_volunteers AS pv
            INNER JOIN project AS p
                ON pv.project_id = p.project_id
            INNER JOIN organization AS o
                ON p.organization_id = o.organization_id
            WHERE pv.user_id = $1
            ORDER BY p.project_date ASC;
        `;

        const result = await db.query(query, [userId]);

        return result.rows;
    } catch (error) {
        console.error('Error retrieving volunteer projects:', error);
        throw error;
    }
};

export {
    addVolunteer,
    removeVolunteer,
    getProjectsByVolunteer
};
