# AWS S3 Static Website Hosting Assignment

Name: Kushal
Registration Number: 12311721
Deployed Website Link: http://cipher-assignment-kushal-12345.s3-website.us-east-2.amazonaws.com/

S3 Bucket with uploaded files visible:
<img width="1363" height="611" alt="image" src="https://github.com/user-attachments/assets/74d037d7-98c2-4bbb-8f41-de151c127498" />
Versioning view showing multiple versions:
<img width="1364" height="598" alt="cipher_schools_assignment_2" src="https://github.com/user-attachments/assets/7235acc0-8958-4d71-93ee-ab0b44d67f0e" />
Lifecycle rule configuration:
<img width="1366" height="613" alt="cipher_schools_assignment_3" src="https://github.com/user-attachments/assets/da2de95b-e4a6-451b-bfe9-54fa26109276" />
## Challenges Faced:
Initially faced a 403 Forbidden error when accessing the S3 URL, but resolved it by correctly configuring the JSON Bucket Policy to allow public `s3:GetObject` actions.
