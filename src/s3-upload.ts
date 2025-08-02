import * as AWS from 'aws-sdk';
import * as fs from 'fs';
import * as path from 'path';

// Configure AWS SDK
AWS.config.update({
  region: 'us-east-1',
  credentials: new AWS.SharedIniFileCredentials({
    profile: '777230094033_AdministratorAccess'
  })
});

const s3 = new AWS.S3();
const bucketName = 'mcp-test-777230094033-' + Date.now();
const csvFileName = 'dummy_data.csv';

async function createS3BucketWithPublicAccess(): Promise<void> {
  try {
    console.log(`Creating S3 bucket: ${bucketName}`);
    
    // Create the bucket
    await s3.createBucket({
      Bucket: bucketName
    }).promise();
    
    console.log(`✅ Bucket ${bucketName} created successfully`);
    
    // Configure bucket for public access
    console.log('Configuring bucket for public access...');
    
    // Remove public access block
    await s3.putPublicAccessBlock({
      Bucket: bucketName,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: false,
        IgnorePublicAcls: false,
        BlockPublicPolicy: false,
        RestrictPublicBuckets: false
      }
    }).promise();
    
    // Add bucket policy for public read access
    const bucketPolicy = {
      Version: '2012-10-17',
      Statement: [
        {
          Sid: 'PublicReadGetObject',
          Effect: 'Allow',
          Principal: '*',
          Action: 's3:GetObject',
          Resource: `arn:aws:s3:::${bucketName}/*`
        }
      ]
    };
    
    await s3.putBucketPolicy({
      Bucket: bucketName,
      Policy: JSON.stringify(bucketPolicy)
    }).promise();
    
    console.log('✅ Bucket configured for public access');
    
  } catch (error: any) {
    if (error.code === 'BucketAlreadyExists') {
      console.log(`⚠️  Bucket ${bucketName} already exists, continuing...`);
    } else {
      console.error('❌ Error creating bucket:', error);
      throw error;
    }
  }
}

async function uploadCSVFile(): Promise<void> {
  try {
    console.log(`Uploading ${csvFileName} to bucket ${bucketName}...`);
    
    const fileContent = fs.readFileSync(csvFileName);
    
    await s3.upload({
      Bucket: bucketName,
      Key: csvFileName,
      Body: fileContent,
      ContentType: 'text/csv'
    }).promise();
    
    console.log(`✅ File ${csvFileName} uploaded successfully`);
    // Get the public URL
    const publicUrl = `https://${bucketName}.s3.amazonaws.com/${csvFileName}`;
    console.log(`🌐 Public URL: ${publicUrl}`);
  } catch (error: any) {
    console.error('❌ Error uploading file:', error);
    throw error;
  }
}

async function main(): Promise<void> {
  try {
    console.log('🚀 Starting S3 bucket creation and file upload...\n');
    await createS3BucketWithPublicAccess();
    await uploadCSVFile();
    console.log('\n🎉 All operations completed successfully!');
    console.log(`📁 Bucket: ${bucketName}`);
    console.log(`📄 File: ${csvFileName}`);
    console.log(`🔗 Public URL: https://${bucketName}.s3.amazonaws.com/${csvFileName}`);
  } catch (error: any) {
    console.error('💥 Error in main process:', error);
    process.exit(1);
  }
}

// Run the script
main();