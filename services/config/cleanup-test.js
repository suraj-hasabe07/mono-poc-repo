// Cleanup script to remove existing Customer schemas
require('dotenv').config();

const baseUrl = 'http://localhost:3000';

async function cleanup() {
    console.log('🧹 Cleaning up existing Customer schemas...');

    try {
        // Get all schemas
        const response = await fetch(`${baseUrl}/schemas`);
        if (response.ok) {
            const data = await response.json();
            const customerSchemas = data.data.filter(schema => schema.name === 'Customer');

            console.log(`Found ${customerSchemas.length} Customer schemas to delete`);

            // Delete each Customer schema
            for (const schema of customerSchemas) {
                console.log(`Deleting schema ID: ${schema.id}`);
                const deleteResponse = await fetch(`${baseUrl}/schemas/id/${schema.id}`, {
                    method: 'DELETE'
                });

                if (deleteResponse.ok) {
                    console.log(`✅ Deleted schema ${schema.id}`);
                } else {
                    const errorData = await deleteResponse.json();
                    console.log(`❌ Failed to delete schema ${schema.id}:`, errorData);
                }
            }
        }

        console.log('✅ Cleanup completed');
    } catch (error) {
        console.error('❌ Cleanup failed:', error.message);
    }
}

cleanup();