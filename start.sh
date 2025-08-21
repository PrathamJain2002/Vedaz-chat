#!/bin/bash

echo "Starting Vedaz Chatbot Development Environment..."
echo

echo "Installing dependencies..."
npm run install:all

echo
echo "Starting MongoDB (make sure MongoDB is running on localhost:27017)"
echo "Starting backend server..."
gnome-terminal --title="Backend Server" -- bash -c "npm run dev:server; exec bash" &

echo
echo "Waiting for backend to start..."
sleep 5

echo
echo "Starting mobile app..."
gnome-terminal --title="Mobile App" -- bash -c "npm run dev:mobile; exec bash" &

echo
echo "Development environment started!"
echo "Backend: http://localhost:3000"
echo "Mobile: Expo development server"
echo
echo "Press Ctrl+C to exit..."
wait
