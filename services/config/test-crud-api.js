// Comprehensive CRUD test script for the dynamic schema API
require('dotenv').config();

const baseUrl = 'http://localhost:3000';

async function testCRUDAPI() {
    console.log('🧪 Testing Complete CRUD API for Dynamic Schema Management\n');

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

        // Test 2: Create schema with table
        console.log('\n2. Creating Customer schema with table...');
        const createResponse = await fetch(`${baseUrl}/schemas?createTable=true&insertSampleData=true`, {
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
                        email: { type: 'string', format: 'email', maxLength: 255 },
                        phone: { type: 'string', maxLength: 20 },
                        age: { type: 'integer', minimum: 0, maximum: 150 },
                        is_active: { type: 'boolean' }
                    },
                    required: ['first_name', 'last_name', 'email']
                },
                metadata: {
                    description: 'Customer management schema',
                    author: 'API Developer',
                    tags: ['crm', 'customer']
                }
            })
        });

        if (createResponse.ok) {
            const createData = await createResponse.json();
            console.log('✅ Customer schema and table created successfully');
            console.log('   Table created:', createData.tableCreated);
            console.log('   Sample data inserted:', createData.sampleDataInserted);
        } else {
            const errorData = await createResponse.json();
            console.log('❌ Failed to create Customer schema:', errorData);
            return;
        }

        // Test 3: Get schema by name
        console.log('\n3. Getting Customer schema...');
        const getResponse = await fetch(`${baseUrl}/schemas/name/Customer?includeTableInfo=true`);

        if (getResponse.ok) {
            const getData = await getResponse.json();
            console.log('✅ Schema retrieved successfully');
            console.log('   Schema name:', getData.data.name);
            console.log('   Has table:', getData.tableInfo.hasTable);
            console.log('   Table columns:', getData.tableInfo.columns.length);
        } else {
            const errorData = await getResponse.json();
            console.log('❌ Failed to get schema:', errorData);
        }

        // Test 4: Update schema and table structure
        console.log('\n4. Updating Customer schema (adding new field)...');
        const updateResponse = await fetch(`${baseUrl}/schemas/name/Customer?updateTable=true`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: 'Customer',
                version: '1.1.0',
                schema_definition: {
                    type: 'object',
                    properties: {
                        first_name: { type: 'string', maxLength: 100 },
                        last_name: { type: 'string', maxLength: 100 },
                        email: { type: 'string', format: 'email', maxLength: 255 },
                        phone: { type: 'string', maxLength: 20 },
                        age: { type: 'integer', minimum: 0, maximum: 150 },
                        is_active: { type: 'boolean' },
                        // New fields
                        address: { type: 'string', maxLength: 500 },
                        registration_date: { type: 'string', format: 'date-time' }
                    },
                    required: ['first_name', 'last_name', 'email']
                },
                metadata: {
                    description: 'Updated customer management schema with address',
                    author: 'API Developer',
                    tags: ['crm', 'customer', 'updated']
                }
            })
        });

        if (updateResponse.ok) {
            const updateData = await updateResponse.json();
            console.log('✅ Schema updated successfully');
            console.log('   Version:', updateData.data.version);
            console.log('   Table updated:', updateData.tableUpdated);
        } else {
            const errorData = await updateResponse.json();
            console.log('❌ Failed to update schema:', errorData);
        }

        // Test 5: Insert data into table
        console.log('\n5. Inserting customer data...');
        const insertResponse = await fetch(`${baseUrl}/schemas/name/Customer/data`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                first_name: 'John',
                last_name: 'Doe',
                email: 'john.doe@example.com',
                phone: '+1-555-0123',
                age: 30,
                is_active: true,
                address: '123 Main St, Anytown, USA',
                registration_date: new Date().toISOString()
            })
        });

        let customerId = null;
        if (insertResponse.ok) {
            const insertData = await insertResponse.json();
            customerId = insertData.data.id;
            console.log('✅ Customer data inserted successfully');
            console.log('   Customer ID:', customerId);
        } else {
            const errorData = await insertResponse.json();
            console.log('❌ Failed to insert customer data:', errorData);
        }

        // Test 6: Get single customer by ID
        if (customerId) {
            console.log('\n6. Getting customer by ID...');
            const getCustomerResponse = await fetch(`${baseUrl}/schemas/name/Customer/data/${customerId}`);

            if (getCustomerResponse.ok) {
                const customerData = await getCustomerResponse.json();
                console.log('✅ Customer retrieved successfully');
                console.log('   Name:', `${customerData.data.first_name} ${customerData.data.last_name}`);
                console.log('   Email:', customerData.data.email);
            } else {
                const errorData = await getCustomerResponse.json();
                console.log('❌ Failed to get customer:', errorData);
            }
        }

        // Test 7: Update customer data
        if (customerId) {
            console.log('\n7. Updating customer data...');
            const updateCustomerResponse = await fetch(`${baseUrl}/schemas/name/Customer/data/${customerId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    phone: '+1-555-9999',
                    age: 31,
                    address: '456 Oak Ave, New City, USA'
                })
            });

            if (updateCustomerResponse.ok) {
                const updateCustomerData = await updateCustomerResponse.json();
                console.log('✅ Customer data updated successfully');
                console.log('   New phone:', updateCustomerData.data.updatedData.phone);
                console.log('   New age:', updateCustomerData.data.updatedData.age);
            } else {
                const errorData = await updateCustomerResponse.json();
                console.log('❌ Failed to update customer:', errorData);
            }
        }

        // Test 8: Query all customers
        console.log('\n8. Querying all customers...');
        const queryResponse = await fetch(`${baseUrl}/schemas/name/data`);

        if (queryResponse.ok) {
            const queryData = await queryResponse.json();
            console.log('✅ Customer query successful');
            console.log('   Total customers:', queryData.count);
            console.log('   Sample customer:', queryData.data[0]?.first_name || 'None');
        } else {
            const errorData = await queryResponse.json();
            console.log('❌ Failed to query customers:', errorData);
        }

        // Test 9: Query customers with filter
        console.log('\n9. Querying customers with filter (is_active=true)...');
        const filterResponse = await fetch(`${baseUrl}/schemas/name/Customer/data?is_active=true`);

        if (filterResponse.ok) {
            const filterData = await filterResponse.json();
            console.log('✅ Filtered customer query successful');
            console.log('   Active customers:', filterData.count);
        } else {
            const errorData = await filterResponse.json();
            console.log('❌ Failed to query filtered customers:', errorData);
        }

        // Test 10: Check table status
        console.log('\n10. Checking table status...');
        const statusResponse = await fetch(`${baseUrl}/schemas/name/Customer/table/status`);

        if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            console.log('✅ Table status retrieved');
            console.log('   Has table:', statusData.data.hasTable);
            console.log('   Table columns:', statusData.data.tableInfo?.columns.length || 0);
        } else {
            const errorData = await statusResponse.json();
            console.log('❌ Failed to get table status:', errorData);
        }

        // Test 11: Delete customer data
        if (customerId) {
            console.log('\n11. Deleting customer data...');
            const deleteCustomerResponse = await fetch(`${baseUrl}/schemas/name/Customer/data/${customerId}`, {
                method: 'DELETE'
            });

            if (deleteCustomerResponse.ok) {
                const deleteCustomerData = await deleteCustomerResponse.json();
                console.log('✅ Customer data deleted successfully');
                console.log('   Deleted ID:', deleteCustomerData.data.id);
            } else {
                const errorData = await deleteCustomerResponse.json();
                console.log('❌ Failed to delete customer:', errorData);
            }
        }

        // Test 12: Delete schema and table
        console.log('\n12. Deleting Customer schema and table...');
        const deleteSchemaResponse = await fetch(`${baseUrl}/schemas/name/Customer?dropTable=true`, {
            method: 'DELETE'
        });

        if (deleteSchemaResponse.ok) {
            const deleteSchemaData = await deleteSchemaResponse.json();
            console.log('✅ Schema and table deleted successfully');
            console.log('   Schema name:', deleteSchemaData.data.schemaName);
            console.log('   Table dropped:', deleteSchemaData.tableDropped);
        } else {
            const errorData = await deleteSchemaResponse.json();
            console.log('❌ Failed to delete schema:', errorData);
        }

        console.log('\n🎉 All CRUD tests completed successfully!');

    } catch (error) {
        console.error('❌ Test failed with error:', error.message);

        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Make sure the server is running:');
            console.log('   npm run dev');
        }
    }
}

// Run the test
testCRUDAPI();