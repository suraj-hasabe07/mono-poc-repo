// Test script for the dynamic table API
require('dotenv').config();

const baseUrl = 'http://localhost:3000';

async function testAPI() {
    console.log('🧪 Testing Dynamic Table API\n');

    try {
        // Test 1: Check if server is running
        console.log('1. Testing server health...');
        const healthResponse = await fetch(`${baseUrl}/health`);
        if (healthResponse.ok) {
            console.log('✅ Server is running');
        } else {
            console.log('❌ Server health check failed');
            return;
        }

        // Test 2: Check table status for Customer
        console.log('\n2. Checking Customer table status...');
        const statusResponse = await fetch(`${baseUrl}/schemas/Customer/table/status`);
        const statusData = await statusResponse.json();
        console.log('Status response:', JSON.stringify(statusData, null, 2));

        if (!statusData.data?.hasTable) {
            console.log('\n❌ Customer table does not exist. Creating it first...');

            // Create Customer schema with table
            const createResponse = await fetch(`${baseUrl}/schemas?createTable=true`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: 'Customer',
                    version: '1.0.0',
                    schema_definition: {
                        type: 'object',
                        properties: {
                            first_name: { type: 'string', maxLength: 100 },
                            last_name: { type: 'string', maxLength: 100 },
                            email: { type: 'string', format: 'email' },
                            age: { type: 'integer', minimum: 0 }
                        },
                        required: ['first_name', 'last_name', 'email']
                    }
                })
            });

            if (createResponse.ok) {
                const createData = await createResponse.json();
                console.log('✅ Customer schema and table created:', createData.message);
            } else {
                const errorData = await createResponse.json();
                console.log('❌ Failed to create Customer schema:', errorData);
                return;
            }
        } else {
            console.log('✅ Customer table exists');
        }

        // Test 3: Insert data
        console.log('\n3. Testing data insertion...');
        const insertResponse = await fetch(`${baseUrl}/schemas/Customer/data`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                first_name: 'John',
                last_name: 'Doe',
                email: 'john.doe@example.com',
                age: 30
            })
        });

        if (insertResponse.ok) {
            const insertData = await insertResponse.json();
            console.log('✅ Data inserted successfully:', insertData.message);
            console.log('Inserted record ID:', insertData.data.id);
        } else {
            const errorData = await insertResponse.json();
            console.log('❌ Data insertion failed:', errorData);
            console.log('Response status:', insertResponse.status);
        }

        // Test 4: Query data
        console.log('\n4. Testing data query...');
        const queryResponse = await fetch(`${baseUrl}/schemas/Customer/data`);

        if (queryResponse.ok) {
            const queryData = await queryResponse.json();
            console.log('✅ Data query successful');
            console.log('Records found:', queryData.count);
            console.log('Sample record:', queryData.data[0]);
        } else {
            const errorData = await queryResponse.json();
            console.log('❌ Data query failed:', errorData);
        }

    } catch (error) {
        console.error('❌ Test failed with error:', error.message);

        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Make sure the server is running:');
            console.log('   npm run dev');
        }
    }
}

// Run the test
testAPI();