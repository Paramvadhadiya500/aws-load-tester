const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");

// 1. SETUP (Hardcoded Region to be safe)
const dbClient = new DynamoDBClient({ region: "ap-south-1" });
const docClient = DynamoDBDocumentClient.from(dbClient);

exports.handler = async (event) => {
    try {
        // 2. GET TARGET (From Queue or Test Event)
        let targetUrl = "https://jsonplaceholder.typicode.com/posts/1";
        if (event.Records && event.Records[0] && event.Records[0].body) {
            targetUrl = event.Records[0].body;
        }

        console.log("🫡 Bulletproof Soldier Reporting! Target:", targetUrl);

        // 3. THE SUPER LOOP (Attack 10 times!)
        const BATCH_SIZE = 10; 
        const promises = [];

        for (let i = 0; i < BATCH_SIZE; i++) {
            promises.push(performAttack(targetUrl));
        }

        // Wait for all 10 to finish
        await Promise.all(promises);

        return { statusCode: 200, body: "Mission Accomplished" };
        
    } catch (e) {
        console.error("❌ CRITICAL FAILURE:", e);
        return { statusCode: 500, error: e.message };
    }
};

async function performAttack(url) {
    const startTime = Date.now();
    try {
        // A. ATTACK
        await fetch(url); 
        const duration = Date.now() - startTime;
        
        // B. GENERATE SIMPLE ID (No Crypto Library needed)
        const simpleID = "mission-" + Date.now() + "-" + Math.floor(Math.random() * 100000);

        // C. WRITE TO DB (Hardcoded Table Name to prevent errors)
        await docClient.send(new PutCommand({
            TableName: "RobotAttackLogs", // <--- Hardcoded for safety
            Item: {
                MissionID: simpleID,
                Timestamp: Date.now(),
                Target: url,
                Duration: duration,
                Status: "Success"
            }
        }));
    } catch (error) {
        console.error("Attack Failed:", error.message);
    }
}