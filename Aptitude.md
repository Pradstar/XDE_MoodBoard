# Assessment Answers

Q1. C) 42
Q2. C) Some Razzies are Bloop
Q3. B) 15
Q4. B) Hour 2
Q5. C) -4%
Q6. B) 12
Q7. B) 2
Q8. C) A D C B
Q9. C) 403
Q10. B) SELECT user_id FROM orders GROUP BY user_id HAVING SUM(amount) > 500;
Q11. A) O(1)
Q12. C) In environment variables on the server, kept out of the repository
Q13. B) Revoke or rotate the key immediately, then remove it from the history
Q14. B) useEffect
Q15. B)The browser blocks requests to a different address. The API must say that the frontend is allowed. This is done with CORS headers.

S1. From typing a URL to seeing a page
1. The browser finds the server's address using DNS.
2. It connects to the server. For https, the connection is made secure.
3. It sends a request, like `GET /`.
4. The server gets the request, runs its code, and may read the database. Then it sends back a response with a status like 200.
5. The browser reads the HTML, loads the CSS, JavaScript and images, and shows the page.

S2. A bug that took me more than an hour to fix and all the mistakes that i made were mostly GET Errors or random errors created by my spelling mistakes of imp vars. In my Mood Board app, the artwork images did not show. I only saw grey boxes. The browser error did not explain the issue exactly plus this was a little beyond me. My idea was to try everything and just try to narrow the issue down.So,I opened one image link in a new tab. It worked this way. So after that I then checked the Network tab and saw a 403 error. The museum's server blocks its images when they are used on other websites. This came up as an ORB blocker. It was pretty persistant but regardless had to fix it to make this work. So, I fixed it by making my backend download the images and send them to the browser. After that, the images showed. I learned to check the real status code, and to test one request by itself. I also made a small mistake later: I wrote `VITE_APP_URL` instead of `VITE_API_URL`. Now I check names carefully.
