import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function POST(request) {
  try {
    const body = await request.json();
    const { fullName, email, phone, password, accountType, farmName, location } = body;

    // Basic validation
    if (!fullName || !email || !phone || !password) {
      return NextResponse.json(
        { message: 'Full name, email, phone number, and password are required.' },
        { status: 400 }
      );
    }

    if (accountType === 'farmer' && (!farmName || !farmName.trim())) {
      return NextResponse.json(
        { message: 'Farm name is required for farmer accounts.' },
        { status: 400 }
      );
    }

    // Connect to MongoDB
    await dbConnect();

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return NextResponse.json(
        { message: 'A user with this email address already exists.' },
        { status: 409 }
      );
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user in database
    const newUser = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password: hashedPassword,
      accountType: accountType === 'farmer' ? 'farmer' : 'customer',
      farmName: farmName ? farmName.trim() : '',
      location: location ? location.trim() : '',
    });

    return NextResponse.json(
      {
        message: 'Account created successfully!',
        user: {
          id: newUser._id,
          fullName: newUser.fullName,
          email: newUser.email,
          accountType: newUser.accountType,
          farmName: newUser.farmName,
          location: newUser.location,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration API error:', error);
    return NextResponse.json(
      { message: error.message || 'An error occurred during registration. Please try again.' },
      { status: 500 }
    );
  }
}
