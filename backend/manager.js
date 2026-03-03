const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, ScanCommand } = require("@aws-sdk/lib-dynamodb");
const { SQSClient, SendMessageCommand } = require("@aws-sdk/client-sqs");

// Ensure we are in the right region
const dbClient = new DynamoDBClient({ region: "ap-south-1" });
const docClient = DynamoDBDocumentClient.from(dbClient);
const sqsClient = new SQSClient({ region: "ap-south-1" });

exports.handler = async (event) => {
    try {
        const method = event.requestContext.http.method;

        // --- JOB 1: GET (READ EVERYTHING - NO FILTERS) ---
        if (method === "GET") {
            console.log("🔍 Scanning Table: RobotAttackLogs");

            // 1. Scan the table (Hardcoded name to match your DB)
            const command = new ScanCommand({ 
                TableName: "RobotAttackLogs"
            });
            const response = await docClient.send(command);
            const allItems = response.Items || [];

            console.log(`✅ Found ${allItems.length} items in database.`);

            // 2. Sort Newest First (So you see the latest attacks)
            const sortedItems = allItems.sort((a, b) => {
                const timeA = new Date(a.Timestamp || 0).getTime();
                const timeB = new Date(b.Timestamp || 0).getTime();
                return timeB - timeA;
            });

            // 3. Return Top 50 (Show me the history!)
            return { 
                statusCode: 200, 
                body: JSON.stringify(sortedItems.slice(0, 50)) 
            };
        }

        // --- JOB 2: POST (Launch Attack) ---
        if (method === "POST") {
            const body = JSON.parse(event.body || "{}");
            const count = parseInt(body.count) || 1;
            const target = body.targetUrl || "https://jsonplaceholder.typicode.com/posts/1";
            
            // Get Queue URL from Env Var
            const queueUrl = process.env.QUEUE_URL; 

            const promises = [];
            for (let i = 0; i < count; i++) {
                promises.push(sqsClient.send(new SendMessageCommand({
                    QueueUrl: queueUrl,
                    MessageBody: target
                })));
            }
            await Promise.all(promises);

            return { statusCode: 200, body: JSON.stringify({ message: `🚀 ${count} Robots Deployed!` }) };
        }

        return { statusCode: 200, body: "OK" };

    } catch (e) {
        console.error("ERROR:", e);
        return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
    }
};